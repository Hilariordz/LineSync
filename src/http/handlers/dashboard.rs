use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use serde_json::{Value, json};

use crate::http::handlers::profile_photo;
use crate::models::User;

#[derive(laravel::db::FromRow, serde::Serialize)]
struct ProductionLine {
    id: i64,
    name: String,
    code: String,
    plant: String,
}

pub async fn get_dashboard_scope(user: &User) -> laravel::Result<Value> {
    let id = user.id as i64;

    let lines = db::query!(
        "SELECT
            l.id,
            l.name,
            l.code,
            p.name AS plant
        FROM production_lines l
        JOIN plants p ON p.id = l.plant_id
        JOIN users u ON u.plant_id = p.id
        JOIN roles r ON r.id = u.role_id
        WHERE u.id = {id}
        AND l.is_active = true
        AND p.is_active = true
        AND (
            r.slug = 'admin'
            OR (
                r.slug IN ('supervisor', 'leader')
                AND EXISTS (
                    SELECT 1
                    FROM user_production_lines a
                    WHERE a.user_id = u.id
                    AND a.production_line_id = l.id
                )
            )
        )
        ORDER BY l.name, l.id"
    )
    .select_as::<ProductionLine>()
    .await?;

    let allow_all = db::query!(
        "SELECT EXISTS (
            SELECT 1
            FROM users u
            JOIN roles r ON r.id = u.role_id
            WHERE u.id = {id}
            AND r.slug IN ('admin', 'supervisor')
        )"
    )
    .scalar::<bool>()
    .await?
    .unwrap_or(false);

    Ok(json!({
        "lines": lines,
        "allowAll": allow_all
    }))
}

pub async fn admin(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;
    let scope = get_dashboard_scope(&user).await?;

    Ok(inertia::render("Admin/Dashboard", props! {
        title => "Administración",
        dashboardScope => scope,
        auth => json!({
            "id": user.id,
            "photo": photo,
            "name": &user.name,
            "email": &user.email,
            "role": "Administrador",
            "slug": "admin"
        })
    }))
}

pub async fn supervisor(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;
    let scope = get_dashboard_scope(&user).await?;

    Ok(inertia::render("Supervisor/Dashboard", props! {
        title => "Supervisión de producción",
        dashboardScope => scope,
        auth => json!({
            "id": user.id,
            "photo": photo,
            "name": &user.name,
            "email": &user.email,
            "role": "Supervisor",
            "slug": "supervisor"
        })
    }))
}

pub async fn leader(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;
    let scope = get_dashboard_scope(&user).await?;

    Ok(inertia::render("Leader/Dashboard", props! {
        title => "Captura de producción",
        dashboardScope => scope,
        auth => json!({
            "id": user.id,
            "photo": photo,
            "name": &user.name,
            "email": &user.email,
            "role": "Líder de línea",
            "slug": "leader"
        })
    }))
}