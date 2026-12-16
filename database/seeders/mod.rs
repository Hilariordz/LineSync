mod roles;

use laravel::db::seeder;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    roles::roles().await?;

    Ok(())
}