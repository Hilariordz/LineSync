use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use serde_json::json;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::dashboard::get_dashboard_scope;
use crate::http::handlers::profile_photo;
use crate::models::User;

#[derive(db::FromRow, serde::Serialize)]
struct LineRow {
    id: i64,
    name: String,
    code: String,
    description: String,
    is_active: bool,
    staff_ids: String,
    has_shift_runs: bool,
    archived: bool,
}

#[derive(db::FromRow, serde::Serialize)]
struct StaffRow {
    photo: Option<String>,
    id: i64,
    name: String,
    email: String,
    slug: String,
    is_active: bool,
}

async fn plant_id(
    admin: &User,
    lock: bool,
) -> laravel::Result<i64> {
    let plant = admin.plant_id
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
         JOIN users u ON u.plant_id = p.id
         JOIN roles r ON r.id = u.role_id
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

pub async fn index(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let plant = plant_id(&user, false).await?;

    let lines = db::query!(
        "SELECT
            l.id,
            l.name,
            l.code,
            COALESCE(l.description, '') AS description,
            l.is_active,
            l.archived_at IS NOT NULL AS archived,
            EXISTS (SELECT 1 FROM shift_runs sr WHERE sr.production_line_id = l.id) AS has_shift_runs,
            COALESCE((
                SELECT STRING_AGG(
                    u.id::text,
                    ',' ORDER BY u.id
                )
                FROM user_production_lines a
                JOIN users u
                    ON u.id = a.user_id
                    AND u.plant_id = l.plant_id
                JOIN roles r ON r.id = u.role_id
                WHERE a.production_line_id = l.id
                AND r.slug IN ('supervisor', 'leader')
            ), '') AS staff_ids
        FROM production_lines l
        WHERE l.plant_id = {plant}
        ORDER BY l.is_active DESC, l.name, l.id"
    )
    .select_as::<LineRow>()
    .await?;

    let staff = db::query!(
        "SELECT
            u.id,
            u.name,
            u.email,
            r.slug,
            '/admin/staff/' || u.id::text || '/photo?v=' || f.revision::text AS photo,
            u.is_active
        FROM users u
        JOIN roles r ON r.id = u.role_id
        LEFT JOIN profile_photos f ON f.user_id = u.id
        WHERE u.plant_id = {plant}
        AND r.slug IN ('supervisor', 'leader')
        ORDER BY u.name, u.id"
    )
    .select_as::<StaffRow>()
    .await?;

    let scope = get_dashboard_scope(&user).await?;
    let photo = profile_photo::url(&user).await?;

    Ok(inertia::render(
        "Admin/ProductionLines/Index",
        props! {
            title => "Líneas de producción",
            productionLines => lines,
            staff => staff,
            dashboardScope => scope,
            auth => json!({
                "id": user.id,
                "name": &user.name,
                "email": &user.email,
                "photo": photo,
                "role": "Administrador",
                "slug": "admin"
            })
        },
    ))
}

#[laravel::input]
#[validate(authenticated)]
pub struct LineInput {
    id: Option<i64>,
    #[validate(required, max_length(255))]
    name: String,
    #[validate(required, max_length(255))]
    code: String,
    description: Option<String>,
    staff_ids: Vec<i64>,
}

async fn lock_line(plant: i64, id: i64) -> laravel::Result<bool> {
    db::query!("SELECT archived_at IS NOT NULL FROM production_lines
         WHERE id = {id} AND plant_id = {plant} FOR UPDATE")
        .scalar::<bool>().await?.ok_or_else(|| laravel::abort(404))
}

async fn lock_editable_line(plant: i64, id: i64) -> laravel::Result<()> {
    if lock_line(plant, id).await? {
        invalid!(is_active => "Restaura la línea antes de modificarla.");
    }
    Ok(())
}

async fn ensure_turn_closed(id: i64) -> laravel::Result<()> {
    let running = db::query!("SELECT EXISTS (SELECT 1 FROM shift_runs WHERE production_line_id = {id}
        AND started_at IS NOT NULL AND ended_at IS NULL AND status <> 'demo')")
        .scalar::<bool>().await?.unwrap_or(false);
    if running {
        invalid!(is_active => "Cierra el turno en curso antes de retirar la línea.");
    }
    Ok(())
}

async fn assign_staff(line: i64, plant: i64, mut staff_ids: Vec<i64>) -> laravel::Result<()> {
    staff_ids.sort_unstable();
    staff_ids.dedup();

    db::query!(
        "DELETE FROM user_production_lines a
         USING users u, roles r
         WHERE a.production_line_id = {line}
         AND a.user_id = u.id
         AND u.plant_id = {plant}
         AND u.role_id = r.id
         AND u.is_active = true
         AND r.slug IN ('supervisor', 'leader')"
    )
    .delete()
    .await?;

    for id in staff_ids {
        let inserted = db::query!(
            "INSERT INTO user_production_lines (production_line_id, user_id)
             SELECT {line}, u.id FROM users u
             JOIN roles r ON r.id = u.role_id
             WHERE u.id = {id}
             AND u.plant_id = {plant}
             AND u.is_active = true
             AND r.slug IN ('supervisor', 'leader')"
        )
        .insert()
        .await?;
        if inserted.rows_affected() == 0 {
            invalid!(staff_ids => "Selecciona supervisores o líderes activos de tu planta.");
        }
    }
    Ok(())
}

async fn save(admin: &User, form: LineInput, editing: bool) -> laravel::Result<Redirect> {
    if editing != form.id.is_some() {
        return Err(laravel::abort(422));
    }

    let name = form.name.trim().to_string();
    let code = form.code.trim().to_ascii_uppercase();
    let description = form.description.unwrap_or_default().trim().to_string();
    if name.is_empty() {
        invalid!(name => "Ingresa el nombre de la línea.");
    }
    if code.is_empty() {
        invalid!(code => "Ingresa el código de la línea.");
    }

    let result: laravel::Result<()> = db::transaction(async |_| {
        let plant = plant_id(admin, true).await?;
        let line = if let Some(id) = form.id {
            lock_editable_line(plant, id).await?;
            db::query!(
                "UPDATE production_lines SET name = {name}, code = {code},
                 description = NULLIF({description}, ''), updated_at = NOW()
                 WHERE id = {id} AND plant_id = {plant}"
            ).update().await?;
            id
        } else {
            db::query!(
                "INSERT INTO production_lines (plant_id, name, code, description, is_active, created_at, updated_at)
                 VALUES ({plant}, {name}, {code}, NULLIF({description}, ''), TRUE, NOW(), NOW())
                 RETURNING id"
            ).scalar::<i64>().await?.ok_or_else(|| laravel::abort(500))?
        };

        assign_staff(line, plant, form.staff_ids).await
    }).await;
    if let Err(error) = result {
        if db::is_unique_violation(&error) {
            invalid!(code => "Este código ya está registrado.");
        }
        return Err(error);
    }
    Ok(Redirect::to("/admin/production-lines"))
}

pub async fn store(admin: Authenticated<User>, Valid(form): Valid<LineInput>) -> laravel::Result<Redirect> {
    save(&admin, form, false).await
}

pub async fn update(admin: Authenticated<User>, Valid(form): Valid<LineInput>) -> laravel::Result<Redirect> {
    save(&admin, form, true).await
}

pub mod status {
    use super::*;

    #[laravel::input]
    #[validate(authenticated)]
    pub struct ChangeStatus {
        id: i64,
        is_active: bool,
    }

    pub async fn update(admin: Authenticated<User>, Valid(form): Valid<ChangeStatus>) -> laravel::Result<Redirect> {
        db::transaction(async |_| {
            let plant = plant_id(&admin, true).await?;
            let id = form.id;
            let active = form.is_active;
            lock_editable_line(plant, id).await?;
            if !active {
                ensure_turn_closed(id).await?;
            }
            db::query!(
                "UPDATE production_lines SET is_active = {active}, updated_at = NOW()
                 WHERE id = {id} AND plant_id = {plant}"
            ).update().await?;
            Ok(())
        }).await?;
        Ok(Redirect::to("/admin/production-lines"))
    }
}

#[laravel::input]
#[validate(authenticated)]
pub struct LineId {
    id: i64,
    #[serde(default)]
    delete_history: bool,
}

pub async fn destroy(admin: Authenticated<User>, Valid(form): Valid<LineId>) -> laravel::Result<Redirect> {
    db::transaction(async |_| {
        let plant = plant_id(&admin, true).await?;
        let id = form.id;
        lock_line(plant, id).await?;
        let runs = db::query!("SELECT id FROM shift_runs WHERE production_line_id = {id} ORDER BY id FOR UPDATE")
            .select().await?;
        if !runs.is_empty() {
            if !form.delete_history {
                invalid!(line => "Esta línea tiene turnos. Actualiza el listado y confirma la eliminación del historial.");
            }
            ensure_turn_closed(id).await?;
            db::query!("DELETE FROM hourly_production_logs h USING shift_runs r
                WHERE h.shift_run_id = r.id AND r.production_line_id = {id}").delete().await?;
            db::query!("DELETE FROM production_targets t USING shift_runs r
                WHERE t.shift_run_id = r.id AND r.production_line_id = {id}").delete().await?;
            db::query!("DELETE FROM shift_runs WHERE production_line_id = {id}").delete().await?;
        }
        db::query!("DELETE FROM production_lines WHERE id = {id} AND plant_id = {plant}").delete().await?;
        Ok(())
    }).await?;
    Ok(Redirect::to("/admin/production-lines"))
}

pub mod archive {
    use super::*;

    #[laravel::input]
    #[validate(authenticated)]
    pub struct ChangeArchive {
        id: i64,
        archived: bool,
    }

    pub async fn update(admin: Authenticated<User>, Valid(form): Valid<ChangeArchive>) -> laravel::Result<Redirect> {
        db::transaction(async |_| {
            let plant = plant_id(&admin, true).await?;
            let id = form.id;
            if lock_line(plant, id).await? == form.archived {
                return Ok(());
            }
            if form.archived {
                ensure_turn_closed(id).await?;
            }
            let archived = form.archived;
            db::query!("UPDATE production_lines SET archived_at = CASE WHEN {archived} THEN NOW() ELSE NULL END,
                is_active = FALSE, updated_at = NOW() WHERE id = {id} AND plant_id = {plant}").update().await?;
            Ok(())
        }).await?;
        Ok(Redirect::to("/admin/production-lines"))
    }
}
