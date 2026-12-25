use laravel::db;

use crate::models::User;

pub async fn get_role_slug(
    user: &User,
) -> laravel::Result<Option<String>> {
    let id = user.id as i64;

    let role = db::query!(
        "SELECT r.slug
         FROM users u
         JOIN roles r
            ON r.id = u.role_id
         JOIN plants p
            ON p.id = u.plant_id
         WHERE u.id = {id}
         AND u.is_active = true
         AND p.is_active = true
         AND r.slug IN ('admin', 'supervisor', 'leader')
         LIMIT 1"
    )
    .scalar::<String>()
    .await?;

    Ok(role)
}