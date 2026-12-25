use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde_json::json;

use crate::http::handlers::profile_photo;
use crate::models::User;
use crate::repositories::dashboard::get_dashboard_scope;
use crate::repositories::production_lines::{
    self as repository,
    LineData,
};

pub async fn index(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let (lines, staff) =
        repository::get_directory(&user).await?;

    let scope = get_dashboard_scope(&user).await?;

    let photo = profile_photo::url(&user).await?;

    Ok(inertia::render(
        "Admin/ProductionLines/Index",
        props! {
            title => "Líneas de producción",
            productionLines => lines,
            staff => staff,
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
pub struct LineInput {
    id: Option<i64>,

    #[validate(required, max_length(255))]
    name: String,

    #[validate(required, max_length(255))]
    code: String,

    description: Option<String>,

    staff_ids: Vec<i64>,
}

async fn save(
    admin: &User,
    form: LineInput,
    editing: bool,
) -> laravel::Result<Redirect> {
    if editing != form.id.is_some() {
        return Err(laravel::abort(422));
    }

    let name = form.name.trim().to_string();

    let code = form.code
        .trim()
        .to_ascii_uppercase();

    let description = form.description
        .unwrap_or_default()
        .trim()
        .to_string();

    if name.is_empty() {
        invalid!(
            name => "Ingresa el nombre de la línea."
        );
    }

    if code.is_empty() {
        invalid!(
            code => "Ingresa el código de la línea."
        );
    }

    let data = LineData {
        id: form.id,
        name,
        code,
        description,
        staff_ids: form.staff_ids,
    };

    repository::save_line(admin, data).await?;

    Ok(Redirect::to("/admin/production-lines"))
}

pub async fn store(
    admin: Authenticated<User>,
    Valid(form): Valid<LineInput>,
) -> laravel::Result<Redirect> {
    save(&admin, form, false).await
}

pub async fn update(
    admin: Authenticated<User>,
    Valid(form): Valid<LineInput>,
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

        Ok(Redirect::to("/admin/production-lines"))
    }
}

#[laravel::input]
#[validate(authenticated)]
pub struct LineId {
    id: i64,

    #[serde(default)]
    delete_history: bool,
}

pub async fn destroy(
    admin: Authenticated<User>,
    Valid(form): Valid<LineId>,
) -> laravel::Result<Redirect> {
    repository::delete_line(
        &admin,
        form.id,
        form.delete_history,
    )
    .await?;

    Ok(Redirect::to("/admin/production-lines"))
}

pub mod archive {
    use super::*;

    #[laravel::input]
    #[validate(authenticated)]
    pub struct ChangeArchive {
        id: i64,
        archived: bool,
    }

    pub async fn update(
        admin: Authenticated<User>,
        Valid(form): Valid<ChangeArchive>,
    ) -> laravel::Result<Redirect> {
        repository::update_archive(
            &admin,
            form.id,
            form.archived,
        )
        .await?;

        Ok(Redirect::to("/admin/production-lines"))
    }
}