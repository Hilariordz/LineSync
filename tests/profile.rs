use app::models::User;
use laravel::db;
use laravel::http::client::Attachment;
use laravel::testing::prelude::*;

async fn create_user(
    role: &str,
) -> laravel::Result<User> {
    let user = User::factory().create().await?;

    let id = user.id as i64;

    db::query!(
        "UPDATE users
         SET plant_id = (
                SELECT id
                FROM plants
                WHERE code = 'MTY-01'
             ),
             role_id = (
                SELECT id
                FROM roles
                WHERE slug = {role}
             )
         WHERE id = {id}"
    )
    .update()
    .await?;

    let user = User::find_or_fail(user.id).await?;

    Ok(user)
}

#[laravel::test]
async fn profile_photo_belongs_to_the_signed_in_user(
    app: Application,
) -> laravel::Result<()> {
    app::seeders::database().await?;

    let user = create_user("leader").await?;
    let other = create_user("supervisor").await?;

    app.post("/profile/photo")
        .acting_as(&user)
        .attach(
            "photo",
            Attachment::fake_image(
                "avatar.png",
                32,
                32,
            ),
        )
        .await
        .assert_redirect_to("/profile");

    app.get("/profile/photo")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_header("content-type", "image/png")
        .assert_header(
            "cache-control",
            "private, no-store",
        )
        .assert_header(
            "x-content-type-options",
            "nosniff",
        );

    app.get("/profile/photo")
        .acting_as(&other)
        .await
        .assert_not_found();

    app.post("/profile/photo")
        .acting_as(&user)
        .attach(
            "photo",
            Attachment::fake("invalid.png", 1),
        )
        .await
        .assert_invalid(&["photo"]);

    app.get("/profile/photo")
        .acting_as(&user)
        .await
        .assert_ok();

    Ok(())
}

#[laravel::test]
async fn profile_displays_the_users_assignments_and_verification(
    app: Application,
) -> laravel::Result<()> {
    app::seeders::database().await?;

    let user = User::factory()
        .unverified()
        .create()
        .await?;

    let id = user.id as i64;

    db::query!(
        "UPDATE users
         SET role_id = (
                SELECT id
                FROM roles
                WHERE slug = 'leader'
             ),
             plant_id = (
                SELECT id
                FROM plants
                WHERE code = 'MTY-01'
             )
         WHERE id = {id}"
    )
    .update()
    .await?;

    db::query!(
        "INSERT INTO user_production_lines (
            user_id,
            production_line_id
        )
        SELECT {id}, id
        FROM production_lines
        WHERE code = 'AVP-01'"
    )
    .insert()
    .await?;

    let user = User::find_or_fail(user.id).await?;

    app.get("/profile")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Profile/Index")
        .equals("plant", "Planta Monterrey")
        .equals(
            "dashboardScope.lines.0.code",
            "AVP-01",
        )
        .equals("auth.verified", false);

    Ok(())
}

#[laravel::test]
async fn admin_sees_staff_photos_only_within_their_plant(
    app: Application,
) -> laravel::Result<()> {
    app::seeders::database().await?;

    let admin = create_user("admin").await?;
    let staff = create_user("leader").await?;

    let url = format!(
        "/admin/staff/{}/photo",
        staff.id,
    );

    app.get(&url)
        .acting_as(&admin)
        .await
        .assert_not_found();

    app.post("/profile/photo")
        .acting_as(&staff)
        .attach(
            "photo",
            Attachment::fake_image(
                "foto.png",
                24,
                24,
            ),
        )
        .await
        .assert_redirect_to("/profile");

    app.get(&url)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_header("content-type", "image/png");

    app.get(&url)
        .acting_as(&staff)
        .await
        .assert_forbidden();

    let staff_id = staff.id as i64;

    db::query!(
        "UPDATE users
         SET plant_id = NULL
         WHERE id = {staff_id}"
    )
    .update()
    .await?;

    app.get(&url)
        .acting_as(&admin)
        .await
        .assert_not_found();

    Ok(())
}