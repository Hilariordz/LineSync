use laravel::auth::Authenticated;
use laravel::db;
use laravel::http::UploadedFile;
use laravel::prelude::*;

use crate::models::User;

pub async fn url(user: &User) -> laravel::Result<Option<String>> {
    let id = user.id as i64;
    let revision = db::query!("SELECT revision FROM profile_photos WHERE user_id = {id}")
        .scalar::<i64>()
        .await?;
    Ok(revision.map(|v| format!("/profile/photo?user={id}&v={v}")))
}

#[laravel::input]
#[validate(authenticated)]
pub struct Photo {
    #[validate(required, image, mimes("image/jpeg", "image/png", "image/webp"), max_kilobytes(2048))]
    photo: UploadedFile,
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<Photo>) -> laravel::Result<Redirect> {
    let id = user.id as i64;
    let image = form.photo.bytes().await?.to_vec();
    let content_type = match form.photo.extension() {
        Some("jpg" | "jpeg") => "image/jpeg",
        Some("png") => "image/png",
        Some("webp") => "image/webp",
        _ => return Err(laravel::abort(422)),
    };
    db::query!(
        "INSERT INTO profile_photos (user_id, image, content_type) VALUES ({id}, {image}, {content_type})
         ON CONFLICT (user_id) DO UPDATE SET image = EXCLUDED.image, content_type = EXCLUDED.content_type,
             revision = profile_photos.revision + 1"
    )
    .insert()
    .await?;
    Ok(Redirect::to("/profile"))
}

pub async fn show(user: Authenticated<User>) -> laravel::Result<Response> {
    let id = user.id as i64;
    let row = db::query!("SELECT image, content_type FROM profile_photos WHERE user_id = {id}")
        .select_one()
        .await?
        .ok_or_else(|| laravel::abort(404))?;
    let image: Vec<u8> = row.try_get("image")?;
    let content_type: String = row.try_get("content_type")?;
    Ok(image
        .with_header("content-type", content_type)
        .with_header("cache-control", "private, no-store")
        .with_header("x-content-type-options", "nosniff"))
}
