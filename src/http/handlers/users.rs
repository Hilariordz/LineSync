use laravel::auth::Authenticated;
use laravel::hash::Password;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::profile_photo;
use crate::models::User;
use crate::repositories::dashboard::get_dashboard_scope;
use crate::repositories::users::{
    self as repository,
    AccountData,
};

pub async fn index(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    if !user.is_active || user.plant_id.is_none() {
        return Err(laravel::abort(403));
    }

    let users = repository::get_users(&user).await?;

    let lines = repository::get_line_options(&user).await?;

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

fn saved(
    result: laravel::Result<()>,
) -> laravel::Result<Redirect> {
    if let Err(error) = result {
        if repository::is_duplicate_error(&error) {
            invalid!(
                email => "El correo ya está registrado."
            );
        }

        return Err(error);
    }

    Ok(Redirect::to("/admin/users"))
}

pub async fn store(
    admin: Authenticated<User>,
    Valid(form): Valid<AccountInput>,
) -> laravel::Result<Redirect> {
    let Some(password) = form.password else {
        invalid!(
            password => "Ingresa una contraseña inicial."
        );
    };

    let name = form.name.trim().to_string();

    if name.is_empty() {
        invalid!(
            name => "Ingresa el nombre del usuario."
        );
    }

    let data = AccountData {
        name,
        email: form.email,
        role: form.role,
        line_ids: form.line_ids,
    };

    saved(
        repository::create_user(
            &admin,
            data,
            password,
        )
        .await,
    )
}

pub async fn update(
    admin: Authenticated<User>,
    user: User,
    Valid(form): Valid<AccountInput>,
) -> laravel::Result<Redirect> {
    let name = form.name.trim().to_string();

    if name.is_empty() {
        invalid!(
            name => "Ingresa el nombre del usuario."
        );
    }

    let data = AccountData {
        name,
        email: form.email,
        role: form.role,
        line_ids: form.line_ids,
    };

    saved(
        repository::update_user(
            &admin,
            &user,
            data,
        )
        .await,
    )
}

pub async fn destroy(
    admin: Authenticated<User>,
    user: User,
) -> laravel::Result<Redirect> {
    repository::delete_user(
        &admin,
        &user,
    )
    .await?;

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
        repository::update_status(
            &admin,
            &user,
            form.is_active,
        )
        .await?;

        Ok(Redirect::to("/admin/users"))
    }
}