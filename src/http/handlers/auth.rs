use laravel::auth::Auth;
use laravel::db;
use laravel::hash::Password;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::prelude::*;

use crate::models::User;

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Auth/Login", props! {
        appName => "LineSync"
    })
}

#[laravel::input]
#[validate(anyone)]
pub struct Login {
    #[transform(lowercase)]
    #[validate(required, email)]
    email: String,

    #[validate(required)]
    password: Password,

    #[serde(default)]
    remember: bool,
}

pub async fn get_role_slug(user: &User) -> laravel::Result<Option<String>> {
    let Some(role_id) = user.role_id else {
        return Ok(None);
    };

    let role_id = role_id as i64;

    let role = db::query!(
        "SELECT slug FROM roles WHERE id = {role_id}"
    )
    .scalar::<String>()
    .await?;

    Ok(role)
}

pub async fn login(
    auth: Auth<User>,
    form: Valid<Login>,
) -> laravel::Result<Redirect> {
    let user = auth
        .attempt(&form.email, &form.password)
        .remember(form.remember)
        .await?;

    if !user.is_active {
        auth.logout().await?;
        laravel::validation::invalid!(email => "No se pudo iniciar sesión con estas credenciales.");
    }

    let role = get_role_slug(&user).await?;

    let destination = match role.as_deref() {
        Some("admin") => "/admin/dashboard",
        Some("supervisor") => "/supervisor/dashboard",
        Some("leader") => "/leader/dashboard",
        _ => {
            auth.logout().await?;
            return Err(laravel::abort(403));
        }
    };

    Ok(Redirect::to(destination))
}

pub async fn logout(
    auth: Auth<User>,
    inertia: Inertia,
) -> laravel::Result<Redirect> {
    auth.logout().await?;

    inertia.clear_history();

    Ok(Redirect::to("/login"))
}