use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::models::User;

pub async fn admin(user: Authenticated<User>) -> Page {
    inertia::render("Admin/Dashboard", props! {
        title => "Administración",
        auth => json!({
            "id": user.id,
            "name": &user.name,
            "email": &user.email,
            "role": "Administrador",
            "slug": "admin"
        })
    })
}

pub async fn supervisor(user: Authenticated<User>) -> Page {
    inertia::render("Supervisor/Dashboard", props! {
        title => "Supervisión de producción",
        auth => json!({
            "id": user.id,
            "name": &user.name,
            "email": &user.email,
            "role": "Supervisor",
            "slug": "supervisor"
        })
    })
}

pub async fn leader(user: Authenticated<User>) -> Page {
    inertia::render("Leader/Dashboard", props! {
        title => "Captura de producción",
        auth => json!({
            "id": user.id,
            "name": &user.name,
            "email": &user.email,
            "role": "Líder de línea",
            "slug": "leader"
        })
    })
}