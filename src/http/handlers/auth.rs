use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::User;

pub use crate::repositories::auth::get_role_slug;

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

pub async fn login(
    auth: Auth<User>,
    form: Valid<Login>,
) -> laravel::Result<Redirect> {
    let user = auth
        .attempt(&form.email, &form.password)
        .remember(form.remember)
        .await?;

    let role = match get_role_slug(&user).await {
        Ok(role) => role,
        Err(error) => {
            auth.logout().await?;

            return Err(error);
        }
    };

    let destination = match role.as_deref() {
        Some("admin") => "/admin/dashboard",

        Some("supervisor") => "/supervisor/dashboard",

        Some("leader") => "/leader/dashboard",

        _ => {
            auth.logout().await?;

            invalid!(
                email => "No se pudo iniciar sesión con estas credenciales."
            );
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