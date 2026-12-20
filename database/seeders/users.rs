use laravel::db;
use laravel::db::seeder;
use laravel::model::create;

use crate::models::User;

#[seeder]
pub async fn users() -> laravel::Result<()> {
    let Ok(password) = std::env::var("LINESYNC_SEED_PASSWORD") else {
        return Ok(());
    };

    if password.trim().is_empty() {
        return Ok(());
    }

    let users = [
        ("Administrador", "admin@linesync.test", "admin"),
        ("Supervisor", "supervisor@linesync.test", "supervisor"),
        ("Líder de línea", "leader@linesync.test", "leader"),
    ];

    for (name, email, slug) in users {
        let role_id = db::query!(
            "SELECT id FROM roles WHERE slug = {slug}"
        )
        .scalar::<i64>()
        .await?;

        let Some(role_id) = role_id else {
            continue;
        };

        let exists = db::query!(
            "SELECT COUNT(*) FROM users WHERE email = {email}"
        )
        .scalar::<i64>()
        .await?
        .unwrap_or(0);

        if exists > 0 {
            continue;
        }

        create!(User {
            name: name,
            email: email,
            role_id: role_id as u64,
            is_active: true,
            password: password.as_str(),
            email_verified_at: laravel::now(),
        })
        .await?;
    }

    Ok(())
}
