use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::profile_photo;
use crate::models::User;
use crate::repositories::dashboard::get_dashboard_scope;
use crate::repositories::shifts::{
    self as repository,
    ShiftData,
};

pub async fn index(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let (shifts, timezone) =
        repository::get_directory(&user).await?;

    let photo = profile_photo::url(&user).await?;

    let scope = get_dashboard_scope(&user).await?;

    Ok(inertia::render(
        "Admin/Shifts/Index",
        props! {
            title => "Turnos",
            shifts => shifts,
            timezone => timezone,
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
pub struct ShiftInput {
    id: Option<i64>,

    #[validate(required, max_length(255))]
    name: String,

    #[validate(required, max_length(64))]
    code: String,

    #[validate(required, max_length(5))]
    start_time: String,

    #[validate(required, max_length(5))]
    end_time: String,
}

async fn save(
    admin: &User,
    form: ShiftInput,
    editing: bool,
) -> laravel::Result<Redirect> {
    if editing != form.id.is_some() {
        return Err(laravel::abort(422));
    }

    let name = form.name.trim().to_string();

    let code = form.code
        .trim()
        .to_ascii_uppercase();

    let start_time = form.start_time
        .trim()
        .to_string();

    let end_time = form.end_time
        .trim()
        .to_string();

    if name.is_empty() {
        invalid!(
            name => "Ingresa el nombre del turno."
        );
    }

    if code.is_empty() {
        invalid!(
            code => "Ingresa el código del turno."
        );
    }

    let data = ShiftData {
        id: form.id,
        name,
        code,
        start_time,
        end_time,
    };

    repository::save_shift(admin, data).await?;

    Ok(Redirect::to("/admin/shifts"))
}

pub async fn store(
    admin: Authenticated<User>,
    Valid(form): Valid<ShiftInput>,
) -> laravel::Result<Redirect> {
    save(&admin, form, false).await
}

pub async fn update(
    admin: Authenticated<User>,
    Valid(form): Valid<ShiftInput>,
) -> laravel::Result<Redirect> {
    save(&admin, form, true).await
}

pub mod status {
    use super::*;

    #[laravel::input]
    #[validate(authenticated)]
    pub struct ChangeStatus {
        id: i64,
        is_active: bool,
    }

    pub async fn update(
        admin: Authenticated<User>,
        Valid(form): Valid<ChangeStatus>,
    ) -> laravel::Result<Redirect> {
        repository::update_status(
            &admin,
            form.id,
            form.is_active,
        )
        .await?;

        Ok(Redirect::to("/admin/shifts"))
    }
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteShift {
    id: i64,
}

pub async fn destroy(
    admin: Authenticated<User>,
    Valid(form): Valid<DeleteShift>,
) -> laravel::Result<Redirect> {
    repository::delete_shift(
        &admin,
        form.id,
    )
    .await?;

    Ok(Redirect::to("/admin/shifts"))
}