use laravel::inertia::{self, Page, props};

pub async fn admin() -> Page {
    inertia::render("Admin/Dashboard", props! {
        title => "Administración"
    })
}

pub async fn supervisor() -> Page {
    inertia::render("Supervisor/Dashboard", props! {
        title => "Supervisión de producción"
    })
}

pub async fn leader() -> Page {
    inertia::render("Leader/Dashboard", props! {
        title => "Captura de producción"
    })
}
