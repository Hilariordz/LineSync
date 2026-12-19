use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::http::handlers::{auth, dashboard, profile, welcome};
use crate::http::middleware::{RequiredRole, require_role};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.get("/login", auth::show_login);

    route.post("/login", auth::login)
        .middleware(Throttle::per_minute(5));

    route.post("/logout", auth::logout)
        .middleware(Authenticate);

    route.get("/profile", profile::show)
        .middleware(Authenticate);

    route.get("/admin/dashboard", dashboard::admin)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Admin));

    route.get("/supervisor/dashboard", dashboard::supervisor)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Supervisor));

    route.get("/leader/dashboard", dashboard::leader)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Leader));

    route.fallback(async || laravel::abort(404));
}