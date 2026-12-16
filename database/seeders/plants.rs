use laravel::db;
use laravel::db::seeder;

#[seeder]
pub async fn plants() -> laravel::Result<()> {
    db::query!(
        "INSERT INTO plants
        (company_id, name, code, timezone, is_active, created_at, updated_at)
        SELECT id, 'Planta Monterrey', 'MTY-01',
        'America/Monterrey', true, NOW(), NOW()
        FROM companies
        WHERE slug = 'linesync-demo'
        ON CONFLICT (code) DO NOTHING"
    )
    .insert()
    .await?;

    Ok(())
}