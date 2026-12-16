use laravel::db;
use laravel::db::seeder;

#[seeder]
pub async fn roles() -> laravel::Result<()> {
    db::query!(
        "INSERT INTO roles
        (name, slug, description, created_at, updated_at)
        VALUES
        ('Administrador', 'admin', 'Administración del sistema', NOW(), NOW()),
        ('Supervisor', 'supervisor', 'Supervisión de producción', NOW(), NOW()),
        ('Líder de línea', 'leader', 'Captura de producción', NOW(), NOW())
        ON CONFLICT (slug) DO NOTHING"
    )
    .insert()
    .await?;

    Ok(())
}