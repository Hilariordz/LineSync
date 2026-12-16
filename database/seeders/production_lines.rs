use laravel::db;
use laravel::db::seeder;

#[seeder]
pub async fn production_lines() -> laravel::Result<()> {
    db::query!(
        "INSERT INTO production_lines
        (plant_id, name, code, description, is_active, created_at, updated_at)
        SELECT id, 'Air Vent Passenger', 'AVP-01',
        'Línea de prueba', true, NOW(), NOW()
        FROM plants
        WHERE code = 'MTY-01'
        ON CONFLICT (code) DO UPDATE
        SET plant_id = EXCLUDED.plant_id,
            updated_at = NOW()
        WHERE production_lines.plant_id IS NULL"
    )
    .insert()
    .await?;

    Ok(())
}