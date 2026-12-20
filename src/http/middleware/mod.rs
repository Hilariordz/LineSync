mod handle_inertia_requests;
mod role;

use laravel::http::{Next, middleware};
use laravel::prelude::*;

pub use handle_inertia_requests::HandleInertiaRequests;
pub use role::{RequiredRole, require_role};

#[middleware]
pub async fn active_account(auth: laravel::auth::Auth<crate::models::User>, request: Request, next: Next) -> laravel::Result<Response> {
    if auth.user().await?.is_some_and(|user| !user.is_active) {
        auth.logout().await?;
        return Ok(Redirect::to("/login").into_response());
    }
    Ok(next.run(request).await)
}