use laravel::db;
use laravel::validation::invalid;

use crate::models::User;

pub(crate) async fn get_plant_name(
    user: &User,
) -> laravel::Result<Option<String>> {
    let id = user.id as i64;

    let plant = db::query!(
        "SELECT p.name
         FROM plants p
         JOIN users u
            ON u.plant_id = p.id
         WHERE u.id = {id}
         AND u.is_active = true
         AND p.is_active = true"
    )
    .scalar::<String>()
    .await?;

    Ok(plant)
}

pub(crate) async fn update_profile(
    user: &User,
    name: String,
    email: String,
) -> laravel::Result<()> {
    let id = user.id as i64;

    let result = db::query!(
        "UPDATE users u
         SET name = {name},
             email_verified_at = CASE
                 WHEN u.email <> {email}
                 THEN NULL
                 ELSE u.email_verified_at
             END,
             email = {email},
             updated_at = NOW()
         WHERE u.id = {id}
         AND u.is_active = true
         AND EXISTS (
             SELECT 1
             FROM plants p
             JOIN roles r
                ON r.id = u.role_id
             WHERE p.id = u.plant_id
             AND p.is_active = true
             AND r.slug IN ('admin', 'supervisor', 'leader')
         )
         RETURNING u.id"
    )
    .scalar::<i64>()
    .await;

    match result {
        Ok(Some(_)) => Ok(()),

        Ok(None) => Err(laravel::abort(403)),

        Err(error) => {
            if db::is_unique_violation(&error) {
                invalid!(
                    email => "Este correo electrónico ya está registrado."
                );
            }

            Err(error)
        }
    }
}