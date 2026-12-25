use laravel::auth::{Auth, Authenticated};
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::profile_photo;
use crate::models::User;
use crate::repositories::auth::get_role_slug;
use crate::repositories::dashboard::get_dashboard_scope;
use crate::repositories::profile as repository;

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

    let plant = repository::get_plant_name(&user)
        .await?
        .ok_or_else(|| laravel::abort(403))?;

    let scope = get_dashboard_scope(&user).await?;

    let photo = profile_photo::url(&user).await?;

    Ok(inertia::render("Profile/Index", props! {
        title => "Mi perfil",
        plant => plant,
        dashboardScope => scope,
        auth => json!({
            "id": user.id,
            "name": &user.name,
            "email": &user.email,
            "role": role,
            "photo": photo,
            "verified": user.email_verified_at.is_some(),
            "slug": slug
        })
    }))
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateProfile {
    #[validate(required, max_length(100))]
    name: String,

    #[transform(lowercase)]
    #[validate(
        required,
        email,
        max_length(255),
        unique(User::email, ignore = user)
    )]
    email: String,

    #[validate(required, current_password)]
    current_password: Password,
}

pub async fn update(
    user: Authenticated<User>,
    Valid(form): Valid<UpdateProfile>,
) -> laravel::Result<Redirect> {
    let slug = get_role_slug(&user).await?;

    if slug.is_none() {
        return Err(laravel::abort(403));
    }

    let name = form.name.trim().to_string();

    let email = form.email;

    let _ = form.current_password;

    if name.is_empty() {
        invalid!(
            name => "Ingresa tu nombre completo."
        );
    }

    repository::update_profile(
        &user,
        name,
        email,
    )
    .await?;

    Ok(Redirect::to("/profile"))
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePassword {
    #[validate(required, current_password)]
    current_password: Password,

    #[validate(required, password(min = 12), confirmed)]
    password: Password,
}

pub async fn update_password(
    auth: Auth<User>,
    user: Authenticated<User>,
    Valid(form): Valid<UpdatePassword>,
) -> laravel::Result<Redirect> {
    let slug = get_role_slug(&user).await?;

    if slug.is_none() {
        return Err(laravel::abort(403));
    }

    let _ = form.current_password;

    auth.update_password(&form.password).await?;

    Ok(Redirect::to("/profile"))
}