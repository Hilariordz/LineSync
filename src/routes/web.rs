use laravel::prelude::*;
use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;

use crate::http::handlers::{auth, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.get("/login", auth::show_login);

    route.post("/login", auth::login)
        .middleware(Throttle::per_minute(5));

    route.post("/logout", auth::logout)
        .middleware(Authenticate);

    route.fallback(async || laravel::abort(404));
}