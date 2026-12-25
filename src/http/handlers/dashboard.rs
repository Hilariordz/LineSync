use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::Query;
use laravel::time::civil::Date;
use serde_json::json;

use crate::http::handlers::profile_photo;
use crate::models::User;
use crate::repositories::dashboard as repository;

pub use crate::repositories::dashboard::get_dashboard_scope;

#[laravel::query]
pub struct ProductionFilter {
    date: Option<Date>,
}

pub async fn admin(
    user: Authenticated<User>,
    Query(filter): Query<ProductionFilter>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;

    let scope = repository::get_dashboard_scope(&user).await?;

    let stats = repository::get_admin_stats(&user).await?;

    let roles = repository::get_role_distribution(&user).await?;

    let lines = repository::get_line_overview(&user).await?;

    let production = repository::get_hourly_production(
        &user,
        filter.date,
    )
    .await?;

    Ok(inertia::render("Admin/Dashboard", props! {
        title => "Administración",
        dashboardScope => scope,
        stats => stats,
        roleDistribution => roles,
        lineOverview => lines,
        hourlyProduction => production,
        productionDate => filter.date,
        updatedAt => laravel::now().timestamp().to_string(),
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
    Query(filter): Query<ProductionFilter>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;

    let scope = repository::get_dashboard_scope(&user).await?;

    let production = repository::get_hourly_production(
        &user,
        filter.date,
    )
    .await?;

    Ok(inertia::render("Supervisor/Dashboard", props! {
        title => "Supervisión de producción",
        dashboardScope => scope,
        hourlyProduction => production,
        productionDate => filter.date,
        updatedAt => laravel::now().timestamp().to_string(),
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

    let scope = repository::get_dashboard_scope(&user).await?;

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