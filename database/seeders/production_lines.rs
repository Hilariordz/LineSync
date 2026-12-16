use laravel::db;
use laravel::db::seeder;

#[seeder]
pub async fn production_lines() -> laravel::Result<()> {
    db::query!(
        "INSERT INTO production_lines
        (name, code, description, is_active, created_at, updated_at)
        VALUES
        ('Air Vent Passenger', 'AVP-01', 'Línea de prueba', true, NOW(), NOW())
        ON CONFLICT (code) DO NOTHING"
    )
    .insert()
    .await?;

    Ok(())
}