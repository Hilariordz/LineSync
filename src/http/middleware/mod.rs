mod handle_inertia_requests;
mod role;

use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::User;
use crate::repositories::auth::get_role_slug;

pub use handle_inertia_requests::HandleInertiaRequests;
pub use role::{RequiredRole, require_role};

#[middleware]
pub async fn active_account(
    auth: Auth<User>,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    if let Some(user) = auth.user().await? {
        let role = get_role_slug(&user).await?;

        if role.is_none() {
            auth.logout().await?;

            return Ok(
                Redirect::to("/login").into_response()
            );
        }
    }

    Ok(next.run(request).await)
}