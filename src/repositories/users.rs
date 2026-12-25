use laravel::db;
use laravel::hash::Password;
use laravel::model::create;
use laravel::validation::invalid;

use crate::models::User;

#[derive(db::FromRow, serde::Serialize)]
pub(crate) struct UserRow {
    photo: Option<String>,
    id: i64,
    name: String,
    email: String,
    is_active: bool,
    role: String,
    role_slug: String,
    plant: String,
    lines: String,
    line_ids: String,
    created_at: Option<String>,
}

#[derive(db::FromRow, serde::Serialize)]
pub(crate) struct LineOption {
    id: i64,
    name: String,
    is_active: bool,
}

pub(crate) struct AccountData {
    pub name: String,
    pub email: String,
    pub role: String,
    pub line_ids: Vec<i64>,
}

pub(crate) async fn get_users(
    admin: &User,
) -> laravel::Result<Vec<UserRow>> {
    let id = admin.id as i64;

    let users = db::query!(
        "SELECT
            u.id,
            '/admin/staff/' || u.id::text ||
            '/photo?v=' || f.revision::text AS photo,
            u.name,
            u.email,
            u.is_active,
            COALESCE(r.name, 'Sin rol') AS role,
            COALESCE(r.slug, 'unassigned') AS role_slug,
            p.name AS plant,
            COALESCE(
                STRING_AGG(
                    DISTINCT l.name,
                    ', ' ORDER BY l.name
                ),
                ''
            ) AS lines,
            COALESCE(
                STRING_AGG(
                    DISTINCT l.id::text,
                    ','
                ),
                ''
            ) AS line_ids,
            TO_CHAR(
                u.created_at,
                'DD/MM/YYYY'
            ) AS created_at
        FROM users u
        JOIN plants p
            ON p.id = u.plant_id
        JOIN users current_admin
            ON current_admin.plant_id = p.id
        JOIN roles admin_role
            ON admin_role.id = current_admin.role_id
        LEFT JOIN profile_photos f
            ON f.user_id = u.id
        LEFT JOIN roles r
            ON r.id = u.role_id
        LEFT JOIN user_production_lines a
            ON a.user_id = u.id
        LEFT JOIN production_lines l
            ON l.id = a.production_line_id
            AND l.plant_id = p.id
            AND l.archived_at IS NULL
        WHERE current_admin.id = {id}
        AND current_admin.is_active = true
        AND admin_role.slug = 'admin'
        AND p.is_active = true
        GROUP BY
            f.revision,
            u.id,
            u.name,
            u.email,
            u.is_active,
            u.created_at,
            r.name,
            r.slug,
            p.name
        ORDER BY
            u.created_at DESC NULLS LAST,
            u.id DESC"
    )
    .select_as::<UserRow>()
    .await?;

    Ok(users)
}

pub(crate) async fn get_line_options(
    admin: &User,
) -> laravel::Result<Vec<LineOption>> {
    let id = admin.id as i64;

    let lines = db::query!(
        "SELECT
            l.id,
            l.name,
            l.is_active
        FROM production_lines l
        JOIN plants p
            ON p.id = l.plant_id
        JOIN users u
            ON u.plant_id = p.id
        JOIN roles r
            ON r.id = u.role_id
        WHERE u.id = {id}
        AND u.is_active = true
        AND r.slug = 'admin'
        AND p.is_active = true
        AND l.archived_at IS NULL
        ORDER BY l.name, l.id"
    )
    .select_as::<LineOption>()
    .await?;

    Ok(lines)
}

async fn managed_plant(
    admin: &User,
) -> laravel::Result<i64> {
    let plant = admin
        .plant_id
        .ok_or_else(|| laravel::abort(403))? as i64;

    let id = admin.id as i64;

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

    db::query!(
        "SELECT u.plant_id
         FROM users u
         JOIN roles r
            ON r.id = u.role_id
         WHERE u.id = {id}
         AND u.plant_id = {plant}
         AND u.is_active = true
         AND r.slug = 'admin'"
    )
    .scalar::<i64>()
    .await?
    .ok_or_else(|| laravel::abort(403))
}

async fn managed_account(
    admin: &User,
    user: &User,
) -> laravel::Result<i64> {
    let plant = managed_plant(admin).await?;

    if user.id == admin.id {
        invalid!(
            account => "Utiliza Mi perfil para administrar tu propia cuenta."
        );
    }

    let id = user.id as i64;

    db::query!(
        "SELECT id
         FROM users
         WHERE id = {id}
         AND plant_id = {plant}
         FOR UPDATE"
    )
    .scalar::<i64>()
    .await?
    .ok_or_else(|| laravel::abort(404))?;

    Ok(plant)
}

async fn role_id(
    slug: &str,
) -> laravel::Result<u64> {
    let role = db::query!(
        "SELECT id
         FROM roles
         WHERE slug = {slug}
         AND slug IN ('admin', 'supervisor', 'leader')"
    )
    .scalar::<i64>()
    .await?;

    match role {
        Some(id) => Ok(id as u64),

        None => invalid!(
            role => "El rol seleccionado no está disponible."
        ),
    }
}

async fn assign_lines(
    id: i64,
    plant: i64,
    mut lines: Vec<i64>,
) -> laravel::Result<()> {
    lines.sort_unstable();
    lines.dedup();

    db::query!(
        "DELETE FROM user_production_lines a
         USING production_lines l
         WHERE a.user_id = {id}
         AND l.id = a.production_line_id
         AND l.plant_id = {plant}
         AND l.archived_at IS NULL"
    )
    .delete()
    .await?;

    for line in lines {
        let count = db::query!(
            "INSERT INTO user_production_lines (
                user_id,
                production_line_id
            )
            SELECT
                {id},
                id
            FROM production_lines
            WHERE plant_id = {plant}
            AND id = {line}
            AND archived_at IS NULL"
        )
        .insert()
        .await?;

        if count.rows_affected() == 0 {
            invalid!(
                line_ids => "Selecciona líneas de tu planta."
            );
        }
    }

    Ok(())
}

pub(crate) async fn create_user(
    admin: &User,
    data: AccountData,
    password: Password,
) -> laravel::Result<()> {
    db::transaction(async |_| {
        let plant = managed_plant(admin).await?;
        let role = role_id(&data.role).await?;

        let user = create!(User {
            name: data.name,
            email: data.email,
            role_id: role,
            plant_id: plant as u64,
            password: &password,
            is_active: true,
        })
        .await?;

        assign_lines(
            user.id as i64,
            plant,
            data.line_ids,
        )
        .await
    })
    .await
}

pub(crate) async fn update_user(
    admin: &User,
    user: &User,
    data: AccountData,
) -> laravel::Result<()> {
    db::transaction(async |_| {
        let plant = managed_account(admin, user).await?;

        let id = user.id as i64;
        let role = role_id(&data.role).await? as i64;
        let name = data.name;
        let email = data.email;

        db::query!(
            "UPDATE users
             SET name = {name},
                 role_id = {role},
                 email_verified_at = CASE
                     WHEN email = {email}
                     THEN email_verified_at
                     ELSE NULL
                 END,
                 email = {email},
                 updated_at = NOW()
             WHERE id = {id}
             AND plant_id = {plant}"
        )
        .update()
        .await?;

        assign_lines(
            id,
            plant,
            data.line_ids,
        )
        .await
    })
    .await
}

pub(crate) async fn delete_user(
    admin: &User,
    user: &User,
) -> laravel::Result<()> {
    db::transaction(async |_| {
        let plant = managed_account(admin, user).await?;

        let id = user.id as i64;

        db::query!(
            "DELETE FROM sessions
             WHERE user_id = {id}"
        )
        .delete()
        .await?;

        if let Err(error) = db::query!(
            "DELETE FROM users
             WHERE id = {id}
             AND plant_id = {plant}"
        )
        .delete()
        .await
        {
            if db::is_foreign_key_violation(&error) {
                invalid!(
                    account => "Esta cuenta tiene registros vinculados. Puedes suspenderla para conservar su historial."
                );
            }

            return Err(error);
        }

        Ok(())
    })
    .await
}

pub(crate) async fn update_status(
    admin: &User,
    user: &User,
    active: bool,
) -> laravel::Result<()> {
    db::transaction(async |_| {
        let plant = managed_account(admin, user).await?;

        let id = user.id as i64;

        db::query!(
            "UPDATE users
             SET is_active = {active},
                 updated_at = NOW(),
                 remember_token = CASE
                     WHEN {active}
                     THEN remember_token
                     ELSE NULL
                 END
             WHERE id = {id}
             AND plant_id = {plant}"
        )
        .update()
        .await?;

        if !active {
            db::query!(
                "DELETE FROM sessions
                 WHERE user_id = {id}"
            )
            .delete()
            .await?;
        }

        Ok(())
    })
    .await
}

pub(crate) fn is_duplicate_error(
    error: &laravel::Error,
) -> bool {
    db::is_unique_violation(error)
}