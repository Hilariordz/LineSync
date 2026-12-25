use laravel::db;

use crate::models::User;

#[derive(db::FromRow)]
pub(crate) struct StoredPhoto {
    pub image: Vec<u8>,
    pub content_type: String,
}

pub(crate) async fn get_revision(
    user: &User,
) -> laravel::Result<Option<i64>> {
    let id = user.id as i64;

    let revision = db::query!(
        "SELECT f.revision
         FROM profile_photos f
         JOIN users u
            ON u.id = f.user_id
         JOIN plants p
            ON p.id = u.plant_id
         WHERE u.id = {id}
         AND u.is_active = true
         AND p.is_active = true"
    )
    .scalar::<i64>()
    .await?;

    Ok(revision)
}

pub(crate) async fn save_photo(
    user: &User,
    image: Vec<u8>,
    content_type: &str,
) -> laravel::Result<()> {
    let id = user.id as i64;

    let saved = db::query!(
        "INSERT INTO profile_photos (
            user_id,
            image,
            content_type
        )
        SELECT
            u.id,
            {image},
            {content_type}
        FROM users u
        JOIN plants p
            ON p.id = u.plant_id
        JOIN roles r
            ON r.id = u.role_id
        WHERE u.id = {id}
        AND u.is_active = true
        AND p.is_active = true
        AND r.slug IN ('admin', 'supervisor', 'leader')
        ON CONFLICT (user_id)
        DO UPDATE SET
            image = EXCLUDED.image,
            content_type = EXCLUDED.content_type,
            revision = profile_photos.revision + 1
        RETURNING user_id"
    )
    .scalar::<i64>()
    .await?;

    if saved.is_none() {
        return Err(laravel::abort(403));
    }

    Ok(())
}

pub(crate) async fn get_photo(
    user: &User,
) -> laravel::Result<Option<StoredPhoto>> {
    let id = user.id as i64;

    let photo = db::query!(
        "SELECT
            f.image,
            f.content_type
        FROM profile_photos f
        JOIN users u
            ON u.id = f.user_id
        JOIN plants p
            ON p.id = u.plant_id
        WHERE u.id = {id}
        AND u.is_active = true
        AND p.is_active = true"
    )
    .select_one_as::<StoredPhoto>()
    .await?;

    Ok(photo)
}

pub(crate) async fn get_staff_photo(
    admin: &User,
    staff: &User,
) -> laravel::Result<Option<StoredPhoto>> {
    let admin_id = admin.id as i64;

    let staff_id = staff.id as i64;

    let photo = db::query!(
        "SELECT
            f.image,
            f.content_type
        FROM profile_photos f
        JOIN users staff
            ON staff.id = f.user_id
        JOIN plants p
            ON p.id = staff.plant_id
        JOIN users a
            ON a.plant_id = p.id
        JOIN roles r
            ON r.id = a.role_id
        WHERE a.id = {admin_id}
        AND staff.id = {staff_id}
        AND a.is_active = true
        AND p.is_active = true
        AND r.slug = 'admin'"
    )
    .select_one_as::<StoredPhoto>()
    .await?;

    Ok(photo)
}