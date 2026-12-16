use laravel::db;
use laravel::db::seeder;

#[seeder]
pub async fn companies() -> laravel::Result<()> {
    db::query!(
        "INSERT INTO companies
        (name, slug, is_active, created_at, updated_at)
        SELECT 'LineSync Demo', 'linesync-demo', true, NOW(), NOW()
        WHERE NOT EXISTS (SELECT 1 FROM companies)
        ON CONFLICT (slug) DO NOTHING"
    )
    .insert()
    .await?;

    Ok(())
}