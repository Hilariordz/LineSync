use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use serde_json::json;

use crate::http::handlers::auth::get_role_slug;
use crate::models::User;

pub async fn show(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let slug = get_role_slug(&user).await?;

    let role = match slug.as_deref() {
        Some("admin") => "Administrador",
        Some("supervisor") => "Supervisor",
        Some("leader") => "Líder de línea",
        _ => return Err(laravel::abort(403)),
    };

    Ok(inertia::render("Profile/Index", props! {
        title => "Mi perfil",
        auth => json!({
            "id": user.id,
            "name": &user.name,
            "email": &user.email,
            "role": role,
            "slug": slug
        })
    }))
}