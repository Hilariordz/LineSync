use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;

use crate::http::handlers::{
    auth,
    dashboard,
    production_lines,
    profile,
    profile_photo,
    shifts,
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

            route.get("/staff/{user}/photo", profile_photo::staff_photo);

            route.get("/production-lines", production_lines::index);
            route.delete("/production-lines", production_lines::destroy);
            route.put("/production-lines/archive", production_lines::archive::update);
            route.post("/production-lines", production_lines::store);
            route.put("/production-lines", production_lines::update);
            route.put(
                "/production-lines/status",
                production_lines::status::update,
            );

            route.get("/shifts", shifts::index);
route.post("/shifts", shifts::store);
route.put("/shifts", shifts::update);
route.put("/shifts/status", shifts::status::update);
route.delete("/shifts", shifts::destroy);
        });

    route.get("/supervisor/dashboard", dashboard::supervisor)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Supervisor));

    route.get("/leader/dashboard", dashboard::leader)
        .middleware(Authenticate)
        .middleware(require_role(RequiredRole::Leader));

    route.fallback(async || laravel::abort(404));
}