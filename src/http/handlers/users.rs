use laravel::auth::Authenticated;
use laravel::db;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::dashboard::get_dashboard_scope;
use crate::http::handlers::profile_photo;
use crate::models::User;

#[derive(laravel::db::FromRow, serde::Serialize)]
struct UserRow {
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

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    if !user.is_active || user.plant_id.is_none() {
        return Err(laravel::abort(403));
    }

    let id = user.id as i64;

    let users = db::query!(
        "SELECT
            u.id,
            '/admin/staff/' || u.id::text || '/photo?v=' || f.revision::text AS photo,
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
            COALESCE(STRING_AGG(DISTINCT l.id::text, ','), '') AS line_ids,
            TO_CHAR(u.created_at, 'DD/MM/YYYY') AS created_at
        FROM users u
        JOIN plants p ON p.id = u.plant_id
        JOIN users current_admin
            ON current_admin.plant_id = p.id
        JOIN roles admin_role
            ON admin_role.id = current_admin.role_id
        LEFT JOIN profile_photos f ON f.user_id = u.id
        LEFT JOIN roles r
            ON r.id = u.role_id
        LEFT JOIN user_production_lines a
            ON a.user_id = u.id
        LEFT JOIN production_lines l
            ON l.id = a.production_line_id
            AND l.plant_id = p.id AND l.archived_at IS NULL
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
        ORDER BY u.created_at DESC NULLS LAST, u.id DESC"
    )
    .select_as::<UserRow>()
    .await?;

    let plant_id = user.plant_id.unwrap() as i64;
    let lines =
        db::query!("SELECT id, name, is_active FROM production_lines WHERE plant_id = {plant_id} AND archived_at IS NULL ORDER BY name, id")
            .select_as::<LineOption>()
            .await?;

    let photo = profile_photo::url(&user).await?;
    let scope = get_dashboard_scope(&user).await?;

    Ok(inertia::render(
        "Admin/Users/Index",
        props! {
            title => "Usuarios",
            users => users,
            lineOptions => lines,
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
#[derive(db::FromRow, serde::Serialize)]
struct LineOption {
    id: i64,
    name: String,
    is_active: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct AccountInput {
    #[validate(required, max_length(100))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    email: String,
    #[validate(required, one_of("admin", "supervisor", "leader"))]
    role: String,
    #[validate(password(min = 12))]
    password: Option<Password>,
    line_ids: Vec<i64>,
}

// Serialize administrative changes within the plant before rechecking the actor's authority.
async fn managed_plant(admin: &User) -> laravel::Result<i64> {
    let plant = admin.plant_id.ok_or_else(|| laravel::abort(403))? as i64;
    db::query!("SELECT id FROM plants WHERE id = {plant} AND is_active FOR UPDATE")
        .scalar::<i64>()
        .await?
        .ok_or_else(|| laravel::abort(403))?;
    let id = admin.id as i64;
    db::query!(
        "SELECT u.plant_id FROM users u JOIN roles r ON r.id = u.role_id
        WHERE u.id = {id} AND u.plant_id = {plant} AND u.is_active AND r.slug = 'admin'"
    )
    .scalar::<i64>()
    .await?
    .ok_or_else(|| laravel::abort(403))
}

async fn managed_account(admin: &User, user: &User) -> laravel::Result<i64> {
    let plant = managed_plant(admin).await?;
    if user.id == admin.id {
        invalid!(account => "Utiliza Mi perfil para administrar tu propia cuenta.");
    }
    let id = user.id as i64;
    db::query!("SELECT id FROM users WHERE id = {id} AND plant_id = {plant} FOR UPDATE")
        .scalar::<i64>()
        .await?
        .ok_or_else(|| laravel::abort(404))?;
    Ok(plant)
}

async fn role_id(slug: &str) -> laravel::Result<u64> {
    let role = db::query!("SELECT id FROM roles WHERE slug = {slug}")
        .scalar::<i64>()
        .await?;
    match role {
        Some(id) => Ok(id as u64),
        None => invalid!(role => "El rol seleccionado no está disponible."),
    }
}

async fn assign_lines(id: i64, plant: i64, mut lines: Vec<i64>) -> laravel::Result<()> {
    lines.sort_unstable();
    lines.dedup();
    db::query!("DELETE FROM user_production_lines a USING production_lines l WHERE a.user_id = {id} AND l.id = a.production_line_id AND l.archived_at IS NULL")
        .delete()
        .await?;
    for line in lines {
        let count = db::query!(
            "INSERT INTO user_production_lines (user_id, production_line_id)
            SELECT {id}, id FROM production_lines WHERE plant_id = {plant} AND id = {line} AND archived_at IS NULL"
        )
        .insert()
        .await?;
        if count.rows_affected() == 0 {
            invalid!(line_ids => "Selecciona líneas de tu planta.");
        }
    }
    Ok(())
}

fn saved(result: laravel::Result<()>) -> laravel::Result<Redirect> {
    if let Err(error) = result {
        if db::is_unique_violation(&error) {
            invalid!(email => "El correo ya está registrado.");
        }
        return Err(error);
    }
    Ok(Redirect::to("/admin/users"))
}

pub async fn store(admin: Authenticated<User>, Valid(form): Valid<AccountInput>) -> laravel::Result<Redirect> {
    let Some(password) = form.password else {
        invalid!(password => "Ingresa una contraseña inicial.");
    };
    saved(
        db::transaction(async |_| {
            let plant = managed_plant(&admin).await?;
            let role = role_id(&form.role).await?;
            let user = create!(User {
                name: form.name,
                email: form.email,
                role_id: role,
                plant_id: plant as u64,
                password: &password,
                is_active: true,
            })
            .await?;
            assign_lines(user.id as i64, plant, form.line_ids).await
        })
        .await,
    )
}

pub async fn update(
    admin: Authenticated<User>,
    user: User,
    Valid(form): Valid<AccountInput>,
) -> laravel::Result<Redirect> {
    saved(
        db::transaction(async |_| {
            let plant = managed_account(&admin, &user).await?;
            let id = user.id as i64;
            let role = role_id(&form.role).await? as i64;
            let name = form.name;
            let email = form.email;
            db::query!(
                "UPDATE users SET name = {name}, role_id = {role},
            email_verified_at = CASE WHEN email = {email} THEN email_verified_at ELSE NULL END,
            email = {email}, updated_at = NOW() WHERE id = {id}"
            )
            .update()
            .await?;
            assign_lines(id, plant, form.line_ids).await
        })
        .await,
    )
}

pub async fn destroy(admin: Authenticated<User>, user: User) -> laravel::Result<Redirect> {
    db::transaction(async |_| {
        managed_account(&admin, &user).await?;
        let id = user.id as i64;
        if let Err(error) = db::query!("DELETE FROM users WHERE id = {id}").delete().await {
            if db::is_foreign_key_violation(&error) {
                invalid!(account => "Esta cuenta tiene registros vinculados. Puedes suspenderla para conservar su historial.");
            }
            return Err(error);
        }
        Ok(())
    }).await?;
    Ok(Redirect::to("/admin/users"))
}

pub mod status {
    use super::*;

    #[laravel::input]
    #[validate(authenticated)]
    pub struct ChangeStatus {
        is_active: bool,
    }

    pub async fn update(
        admin: Authenticated<User>,
        user: User,
        Valid(form): Valid<ChangeStatus>,
    ) -> laravel::Result<Redirect> {
        db::transaction(async |_| {
            managed_account(&admin, &user).await?;
            let id = user.id as i64;
            let active = form.is_active;
            db::query!(
                "UPDATE users SET is_active = {active}, updated_at = NOW(),
                remember_token = CASE WHEN {active} THEN remember_token ELSE NULL END WHERE id = {id}"
            )
            .update()
            .await?;
            if !active {
                db::query!("DELETE FROM sessions WHERE user_id = {id}").delete().await?;
            }
            Ok(())
        })
        .await?;
        Ok(Redirect::to("/admin/users"))
    }
}
