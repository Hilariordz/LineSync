mod roles;
mod production_lines;

use laravel::db::seeder;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    roles::roles().await?;
    production_lines::production_lines().await?;

    Ok(())
}