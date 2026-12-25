use laravel::auth::Auth;
use laravel::http::{Next, Request, Response, middleware};

use crate::models::User;
use crate::repositories::auth::get_role_slug;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum RequiredRole {
    Admin,
    Supervisor,
    Leader,
}

impl RequiredRole {
    pub fn slug(&self) -> &'static str {
        match self {
            Self::Admin => "admin",
            Self::Supervisor => "supervisor",
            Self::Leader => "leader",
        }
    }
}

#[middleware]
pub async fn require_role(
    auth: Auth<User>,
    request: Request,
    next: Next,
    role: RequiredRole,
) -> laravel::Result<Response> {
    let Some(user) = auth.user().await? else {
        return Err(laravel::abort(401));
    };

    let user_role = get_role_slug(&user).await?;

    if user_role.as_deref() != Some(role.slug()) {
        return Err(laravel::abort(403));
    }

    Ok(next.run(request).await)
}