use app::models::User;
use laravel::db;
use laravel::testing::prelude::*;

async fn administrator() -> laravel::Result<User> {
    app::seeders::database().await?;
    let user = User::factory().create().await?;
    let id = user.id as i64;
    db::query!(
        "UPDATE users SET role_id = (SELECT id FROM roles WHERE slug = 'admin'),
        plant_id = (SELECT id FROM plants WHERE code = 'MTY-01') WHERE id = {id}"
    )
    .update()
    .await?;
    User::find_or_fail(user.id).await
}

#[laravel::test]
async fn admin_manages_accounts_in_the_directory(app: Application) -> laravel::Result<()> {
    let admin = administrator().await?;
    let line = db::query!("SELECT id FROM production_lines WHERE code = 'AVP-01'")
        .scalar::<i64>()
        .await?
        .unwrap();
    let account = json!({"name":"Usuario de prueba","email":"operador@example.test","role":"leader",
        "line_ids":[line], "password":"primera-clave-segura"});
    app.post("/admin/users")
        .acting_as(&admin)
        .json(&account)
        .await
        .assert_redirect_to("/admin/users");
    let id = db::query!("SELECT id FROM users WHERE email = 'operador@example.test'")
        .scalar::<i64>()
        .await?
        .unwrap();
    let path = format!("/admin/users/{id}");
    let status = format!("{path}/status");
    app.put(&path)
        .acting_as(&admin)
        .json(&json!({"name":"Nuevo nombre","email":"nuevo@example.test",
        "role":"supervisor","line_ids":[]}))
        .await
        .assert_redirect_to("/admin/users");
    let user = User::find_or_fail(id as u64).await?;
    assert_eq!(user.name, "Nuevo nombre");
    assert_eq!(user.plant_id, admin.plant_id);
    app.put(&status)
        .acting_as(&admin)
        .json(&json!({"is_active":false}))
        .await
        .assert_redirect_to("/admin/users");
    let suspended = User::find_or_fail(user.id).await?;
    assert!(!suspended.is_active);
    app.get("/profile")
        .acting_as(&suspended)
        .await
        .assert_redirect_to("/login");
    app.post("/login")
        .json(&json!({"email":"nuevo@example.test","password":"primera-clave-segura"}))
        .await
        .assert_invalid(&["email"]);
    app.put(&status)
        .acting_as(&admin)
        .json(&json!({"is_active":true}))
        .await
        .assert_redirect_to("/admin/users");
    assert!(User::find_or_fail(user.id).await?.is_active);
    app.delete(&path)
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/users");
    assert!(User::find(user.id).await?.is_none());
    Ok(())
}

#[laravel::test]
async fn administrative_mutations_are_scoped_and_atomic(app: Application) -> laravel::Result<()> {
    let admin = administrator().await?;
    let outside = User::factory().create().await?;
    app.delete(format!("/admin/users/{}", outside.id))
        .acting_as(&admin)
        .await
        .assert_not_found();
    app.delete(format!("/admin/users/{}", admin.id))
        .acting_as(&admin)
        .await
        .assert_invalid(&["account"]);
    app.post("/admin/users")
        .acting_as(&admin)
        .json(&json!({"name":"Invalid","email":"invalid@example.test",
        "role":"leader","password":"primera-clave-segura","line_ids":[-1]}))
        .await
        .assert_invalid(&["line_ids"]);
    assert_eq!(
        db::query!("SELECT COUNT(*) FROM users WHERE email = 'invalid@example.test'")
            .scalar::<i64>()
            .await?,
        Some(0)
    );
    Ok(())
}
