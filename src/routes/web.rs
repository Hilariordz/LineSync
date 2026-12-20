use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::http::handlers::{
    auth,
    dashboard,
    profile,
    profile_photo,
    users,
    welcome,
};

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

    route.get("/profile/photo", profile_photo::show)
        .middleware(Authenticate);

    route.post("/profile/photo", profile_photo::store)
        .middleware(Authenticate)
        .middleware(Throttle::per_minute(5));

    route.put("/profile", profile::update)
        .middleware(Authenticate)
        .middleware(Throttle::per_minute(5));

    route.put("/profile/password", profile::update_password)
        .middleware(Authenticate)
        .middleware(Throttle::per_minute(5));

    route.get("/admin/dashboard", dashboard::admin)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Admin));

    route.prefix("/admin")
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Admin))
        .group(|route| {
            route.get("/users", users::index);
            route.post("/users", users::store);
            route.put("/users/{user}", users::update);
            route.put("/users/{user}/status", users::status::update);
            route.delete("/users/{user}", users::destroy);
        });

    route.get("/supervisor/dashboard", dashboard::supervisor)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Supervisor));

    route.get("/leader/dashboard", dashboard::leader)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Leader));

    route.fallback(async || laravel::abort(404));
}