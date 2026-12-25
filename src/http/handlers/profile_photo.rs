use laravel::auth::Authenticated;
use laravel::http::UploadedFile;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::models::User;
use crate::repositories::profile_photo::{
    self as repository,
    StoredPhoto,
};

const MAX_PHOTO_SIZE: usize = 2 * 1024 * 1024;

pub async fn url(
    user: &User,
) -> laravel::Result<Option<String>> {
    let id = user.id;

    let revision = repository::get_revision(user).await?;

    Ok(revision.map(|version| {
        format!("/profile/photo?user={id}&v={version}")
    }))
}

#[laravel::input]
#[validate(authenticated)]
pub struct Photo {
    #[validate(
        required,
        image,
        mimes("image/jpeg", "image/png", "image/webp"),
        max_kilobytes(2048)
    )]
    photo: UploadedFile,
}

fn detect_content_type(
    image: &[u8],
) -> Option<&'static str> {
    if image.starts_with(&[
        0xFF,
        0xD8,
        0xFF,
    ]) {
        return Some("image/jpeg");
    }

    if image.starts_with(&[
        0x89,
        0x50,
        0x4E,
        0x47,
        0x0D,
        0x0A,
        0x1A,
        0x0A,
    ]) {
        return Some("image/png");
    }

    if image.len() >= 12
        && image.starts_with(b"RIFF")
        && &image[8..12] == b"WEBP"
    {
        return Some("image/webp");
    }

    None
}

pub async fn store(
    user: Authenticated<User>,
    Valid(form): Valid<Photo>,
) -> laravel::Result<Redirect> {
    let image = form.photo.bytes().await?.to_vec();

    if image.is_empty() || image.len() > MAX_PHOTO_SIZE {
        invalid!(
            photo => "La imagen debe tener un tamaño máximo de 2 MB."
        );
    }

    let Some(content_type) = detect_content_type(&image) else {
        invalid!(
            photo => "Selecciona una imagen JPG, PNG o WebP válida."
        );
    };

    let valid_extension = matches!(
        (form.photo.extension(), content_type),
        (Some("jpg" | "jpeg"), "image/jpeg")
            | (Some("png"), "image/png")
            | (Some("webp"), "image/webp")
    );

    if !valid_extension {
        invalid!(
            photo => "El formato de la imagen no coincide con su contenido."
        );
    }

    repository::save_photo(
        &user,
        image,
        content_type,
    )
    .await?;

    Ok(Redirect::to("/profile"))
}

fn inline_photo(
    photo: Option<StoredPhoto>,
) -> laravel::Result<Response> {
    let photo = photo
        .ok_or_else(|| laravel::abort(404))?;

    if !matches!(
        photo.content_type.as_str(),
        "image/jpeg" | "image/png" | "image/webp"
    ) {
        return Err(laravel::abort(404));
    }

    if detect_content_type(&photo.image)
        != Some(photo.content_type.as_str())
    {
        return Err(laravel::abort(404));
    }

    Ok(photo.image
        .with_header("content-type", photo.content_type)
        .with_header("cache-control", "private, no-store")
        .with_header("x-content-type-options", "nosniff")
        .with_header("content-disposition", "inline"))
}

pub async fn show(
    user: Authenticated<User>,
) -> laravel::Result<Response> {
    let photo = repository::get_photo(&user).await?;

    inline_photo(photo)
}

pub async fn staff_photo(
    admin: Authenticated<User>,
    user: User,
) -> laravel::Result<Response> {
    let photo = repository::get_staff_photo(
        &admin,
        &user,
    )
    .await?;

    inline_photo(photo)
}