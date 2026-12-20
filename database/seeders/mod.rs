mod roles;
mod companies;
mod plants;
mod production_lines;
mod shifts;
mod users;
mod production_demo;

use laravel::db::seeder;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    roles::roles().await?;
    companies::companies().await?;
    plants::plants().await?;
    production_lines::production_lines().await?;
    shifts::shifts().await?;
    users::users().await?;

    Ok(())
}