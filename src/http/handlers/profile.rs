use laravel::auth::{Auth, Authenticated};
use laravel::db;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::dashboard::get_dashboard_scope;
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

    let id = user.id as i64;

    let plant = db::query!(
        "SELECT p.name
         FROM plants p
         JOIN users u ON u.plant_id = p.id
         WHERE u.id = {id}"
    )
    .scalar::<String>()
    .await?;

    let scope = get_dashboard_scope(&user).await?;
    let photo = super::profile_photo::url(&user).await?;

    Ok(inertia::render("Profile/Index", props! {
        plant => plant,
        dashboardScope => scope,
        title => "Mi perfil",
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
    #[validate(required, email, max_length(255), unique(User::email, ignore = user))]
    email: String,

    #[validate(required, current_password)]
    current_password: Password,
}

pub async fn update(
    user: Authenticated<User>,
    Valid(form): Valid<UpdateProfile>,
) -> laravel::Result<Redirect> {
    let slug = get_role_slug(&user).await?;

    if !matches!(
        slug.as_deref(),
        Some("admin" | "supervisor" | "leader")
    ) {
        return Err(laravel::abort(403));
    }

    let id = user.id as i64;
    let name = form.name.trim().to_string();
    let email = form.email;
    let _ = form.current_password;

    if name.is_empty() {
        return Err(laravel::abort(422));
    }

    db::query!(
        "UPDATE users
         SET name = {name},
             email_verified_at = CASE
                 WHEN email <> {email} THEN NULL
                 ELSE email_verified_at
             END,
             email = {email},
             updated_at = NOW()
         WHERE id = {id}"
    )
    .update()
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

    if !matches!(
        slug.as_deref(),
        Some("admin" | "supervisor" | "leader")
    ) {
        return Err(laravel::abort(403));
    }

    let _ = form.current_password;

    auth.update_password(&form.password).await?;

    Ok(Redirect::to("/profile"))
}
