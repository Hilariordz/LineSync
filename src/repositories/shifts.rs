use laravel::db;
use laravel::validation::invalid;

use crate::models::User;
use crate::services::shift_validator::{
    ShiftError,
    ShiftSchedule,
};

#[derive(db::FromRow, serde::Serialize)]
pub(crate) struct ShiftRow {
    id: i64,
    name: String,
    code: String,
    start_time: String,
    end_time: String,
    duration_minutes: i64,
    is_active: bool,
    crosses_midnight: bool,
}

#[derive(db::FromRow)]
struct ShiftScheduleRow {
    id: i64,
    start_time: String,
    end_time: String,
    is_active: bool,
}

pub(crate) struct ShiftData {
    pub id: Option<i64>,
    pub name: String,
    pub code: String,
    pub start_time: String,
    pub end_time: String,
}

async fn plant_id(
    admin: &User,
    lock: bool,
) -> laravel::Result<i64> {
    let plant = admin
        .plant_id
        .ok_or_else(|| laravel::abort(403))? as i64;

    let id = admin.id as i64;

    if lock {
        db::query!(
            "SELECT id
             FROM plants
             WHERE id = {plant}
             AND is_active = true
             FOR UPDATE"
        )
        .scalar::<i64>()
        .await?
        .ok_or_else(|| laravel::abort(403))?;
    }

    db::query!(
        "SELECT p.id
         FROM plants p
         JOIN users u
            ON u.plant_id = p.id
         JOIN roles r
            ON r.id = u.role_id
         WHERE p.id = {plant}
         AND p.is_active = true
         AND u.id = {id}
         AND u.is_active = true
         AND r.slug = 'admin'"
    )
    .scalar::<i64>()
    .await?
    .ok_or_else(|| laravel::abort(403))
}

async fn lock_shift(
    plant: i64,
    id: i64,
) -> laravel::Result<ShiftScheduleRow> {
    let row = db::query!(
        "SELECT
            id,
            TO_CHAR(start_time, 'HH24:MI') AS start_time,
            TO_CHAR(end_time, 'HH24:MI') AS end_time,
            is_active
         FROM shifts
         WHERE id = {id}
         AND plant_id = {plant}
         FOR UPDATE"
    )
    .select_as::<ShiftScheduleRow>()
    .await?
    .into_iter()
    .next()
    .ok_or_else(|| laravel::abort(404))?;

    Ok(row)
}

async fn is_shift_running(
    shift_id: i64,
) -> laravel::Result<bool> {
    let running = db::query!(
        "SELECT EXISTS (
            SELECT 1
            FROM shift_runs
            WHERE shift_id = {shift_id}
            AND started_at IS NOT NULL
            AND ended_at IS NULL
            AND status <> 'demo'
        )"
    )
    .scalar::<bool>()
    .await?
    .unwrap_or(false);

    Ok(running)
}

async fn has_shift_history(
    shift_id: i64,
) -> laravel::Result<bool> {
    let history = db::query!(
        "SELECT EXISTS (
            SELECT 1
            FROM shift_runs
            WHERE shift_id = {shift_id}
        )"
    )
    .scalar::<bool>()
    .await?
    .unwrap_or(false);

    Ok(history)
}

async fn overlaps_active_shift(
    plant: i64,
    candidate: ShiftSchedule,
    ignore_id: Option<i64>,
) -> laravel::Result<bool> {
    let rows = db::query!(
        "SELECT
            id,
            TO_CHAR(start_time, 'HH24:MI') AS start_time,
            TO_CHAR(end_time, 'HH24:MI') AS end_time,
            is_active
         FROM shifts
         WHERE plant_id = {plant}
         AND is_active = true"
    )
    .select_as::<ShiftScheduleRow>()
    .await?;

    for row in rows {
        if ignore_id == Some(row.id) {
            continue;
        }

        let existing = ShiftSchedule::new(
            &row.start_time,
            &row.end_time,
        )
        .map_err(|_| laravel::abort(500))?;

        if candidate.overlaps(&existing) {
            return Ok(true);
        }
    }

    Ok(false)
}

pub(crate) async fn get_directory(
    admin: &User,
) -> laravel::Result<(Vec<ShiftRow>, String)> {
    let plant = plant_id(admin, false).await?;

    let shifts = db::query!(
        "SELECT
            id,
            name,
            code,
            TO_CHAR(
                start_time, 'HH24:MI'
            ) AS start_time,
            TO_CHAR(
                end_time, 'HH24:MI'
            ) AS end_time,
            (
                EXTRACT(
                    EPOCH FROM (
                        end_time - start_time
                        + CASE
                            WHEN end_time < start_time
                            THEN INTERVAL '1 day'
                            ELSE INTERVAL '0 days'
                          END
                    )
                ) / 60
            )::bigint AS duration_minutes,
            is_active,
            (end_time < start_time) AS crosses_midnight
         FROM shifts
         WHERE plant_id = {plant}
         ORDER BY shifts.start_time, id"
    )
    .select_as::<ShiftRow>()
    .await?;

    let timezone = db::query!(
        "SELECT timezone
         FROM plants
         WHERE id = {plant}"
    )
    .scalar::<String>()
    .await?
    .ok_or_else(|| laravel::abort(404))?;

    Ok((shifts, timezone))
}

pub(crate) async fn save_shift(
    admin: &User,
    data: ShiftData,
) -> laravel::Result<()> {
    let name = data.name;
    let code = data.code;
    let start_time = data.start_time;
    let end_time = data.end_time;

    let schedule = match ShiftSchedule::new(
        &start_time,
        &end_time,
    ) {
        Ok(schedule) => schedule,

        Err(ShiftError::InvalidFormat) => {
            invalid!(
                start_time => "Usa el formato HH:MM (ej. 06:00 o 22:00)."
            );
        }

        Err(ShiftError::InvalidTime) => {
            invalid!(
                end_time => "Ingresa una hora válida entre 00:00 y 23:59."
            );
        }

        Err(ShiftError::ZeroDuration) => {
            invalid!(
                end_time => "La hora de fin debe ser distinta a la de inicio."
            );
        }
    };

    let result: laravel::Result<()> = db::transaction(async |_| {
        let plant = plant_id(admin, true).await?;

        if let Some(id) = data.id {
            let current = lock_shift(plant, id).await?;

            if is_shift_running(id).await? {
                invalid!(
                    name => "Cierra el turno en curso antes de editarlo."
                );
            }

            if current.is_active
                && overlaps_active_shift(
                    plant,
                    schedule,
                    Some(id),
                )
                .await?
            {
                invalid!(
                    start_time => "El horario se superpone con otro turno activo de la planta."
                );
            }

            db::query!(
                "UPDATE shifts
                 SET name = {name},
                     code = {code},
                     start_time = {start_time}::time,
                     end_time = {end_time}::time,
                     updated_at = NOW()
                 WHERE id = {id}
                 AND plant_id = {plant}"
            )
            .update()
            .await?;
        } else {
            if overlaps_active_shift(
                plant,
                schedule,
                None,
            )
            .await?
            {
                invalid!(
                    start_time => "El horario se superpone con otro turno activo de la planta."
                );
            }

            db::query!(
                "INSERT INTO shifts (
                    plant_id,
                    name,
                    code,
                    start_time,
                    end_time,
                    is_active,
                    created_at,
                    updated_at
                )
                VALUES (
                    {plant},
                    {name},
                    {code},
                    {start_time}::time,
                    {end_time}::time,
                    TRUE,
                    NOW(),
                    NOW()
                )"
            )
            .insert()
            .await?;
        }

        Ok(())
    })
    .await;

    if let Err(error) = result {
        if db::is_unique_violation(&error) {
            invalid!(
                code => "Este código de turno ya está registrado en la planta."
            );
        }

        return Err(error);
    }

    Ok(())
}

pub(crate) async fn update_status(
    admin: &User,
    id: i64,
    active: bool,
) -> laravel::Result<()> {
    db::transaction(async |_| {
        let plant = plant_id(admin, true).await?;

        let current = lock_shift(plant, id).await?;

        if !active && is_shift_running(id).await? {
            invalid!(
                is_active => "Cierra el turno en curso antes de desactivarlo."
            );
        }

        if active {
            let schedule = match ShiftSchedule::new(
                &current.start_time,
                &current.end_time,
            ) {
                Ok(schedule) => schedule,

                Err(ShiftError::InvalidFormat) => {
                    invalid!(
                        is_active => "Usa el formato HH:MM."
                    );
                }

                Err(ShiftError::InvalidTime) => {
                    invalid!(
                        is_active => "Ingresa un horario válido."
                    );
                }

                Err(ShiftError::ZeroDuration) => {
                    invalid!(
                        is_active => "La hora de fin debe ser distinta a la de inicio."
                    );
                }
            };

            if overlaps_active_shift(
                plant,
                schedule,
                Some(id),
            )
            .await?
            {
                invalid!(
                    is_active => "No se puede activar porque se superpone con otro turno activo."
                );
            }
        }

        db::query!(
            "UPDATE shifts
             SET is_active = {active},
                 updated_at = NOW()
             WHERE id = {id}
             AND plant_id = {plant}"
        )
        .update()
        .await?;

        Ok(())
    })
    .await
}

pub(crate) async fn delete_shift(
    admin: &User,
    id: i64,
) -> laravel::Result<()> {
    db::transaction(async |_| {
        let plant = plant_id(admin, true).await?;

        lock_shift(plant, id).await?;

        if is_shift_running(id).await? {
            invalid!(
                id => "No puedes eliminar un turno en ejecución."
            );
        }

        if has_shift_history(id).await? {
            invalid!(
                id => "Este turno tiene registros asociados y no puede eliminarse."
            );
        }

        db::query!(
            "DELETE FROM shifts
             WHERE id = {id}
             AND plant_id = {plant}"
        )
        .delete()
        .await?;

        Ok(())
    })
    .await
}