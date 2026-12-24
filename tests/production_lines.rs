use app::models::User;
use laravel::db;
use laravel::testing::prelude::*;

#[laravel::test]
async fn admin_manages_lines_without_losing_assignments_or_shift_history(app: Application) -> laravel::Result<()> {
    app::seeders::database().await?;
    let admin = User::factory().create().await?;
    let staff = User::factory().create().await?;
    for (id, slug) in [(admin.id as i64, "admin"), (staff.id as i64, "supervisor")] {
        db::query!(
            "UPDATE users SET role_id = (SELECT id FROM roles WHERE slug = {slug}),
            plant_id = (SELECT id FROM plants WHERE code = 'MTY-01') WHERE id = {id}"
        )
        .update()
        .await?;
    }
    let admin = User::find_or_fail(admin.id).await?;
    let path = "/admin/production-lines";
    app.get(path)
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/ProductionLines/Index");
    let mut form = json!({"name":"Ensamble","code":" ens-02 ","staff_ids":[staff.id,staff.id]});
    app.post(path)
        .acting_as(&admin)
        .json(&form)
        .await
        .assert_redirect_to(path);
    let id = db::query!("SELECT id FROM production_lines WHERE code = 'ENS-02'")
        .scalar::<i64>()
        .await?
        .unwrap();
    app.post(path)
        .acting_as(&admin)
        .json(&form)
        .await
        .assert_invalid(&["code"]);
    form["id"] = json!(id);
    form["name"] = json!("Ensamble final");
    form["staff_ids"] = json!([admin.id]);
    app.put(path)
        .acting_as(&admin)
        .json(&form)
        .await
        .assert_invalid(&["staff_ids"]);
    assert_eq!(
        db::query!("SELECT name FROM production_lines WHERE id = {id}")
            .scalar::<String>()
            .await?
            .as_deref(),
        Some("Ensamble")
    );
    let staff_id = staff.id as i64;
    db::query!("UPDATE users SET is_active = FALSE WHERE id = {staff_id}")
        .update()
        .await?;
    form["staff_ids"] = json!([]);
    app.put(path)
        .acting_as(&admin)
        .json(&form)
        .await
        .assert_redirect_to(path);
    assert_eq!(
        db::query!("SELECT user_id FROM user_production_lines WHERE production_line_id = {id}")
            .scalar::<i64>()
            .await?,
        Some(staff_id)
    );

    db::query!("INSERT INTO shift_runs (production_line_id, shift_id, production_date, started_at, status)
        SELECT {id}, s.id, CURRENT_DATE, NOW(), 'running' FROM shifts s JOIN production_lines l ON l.plant_id = s.plant_id
        WHERE l.id = {id} ORDER BY s.id LIMIT 1").insert().await?;
    let status = "/admin/production-lines/status";
    let disable = json!({"id":id,"is_active":false});
    app.put(status)
        .acting_as(&admin)
        .json(&disable)
        .await
        .assert_invalid(&["is_active"]);
    let archive = "/admin/production-lines/archive";
    let archive_line = json!({"id":id, "archived":true});
    app.put(archive)
        .acting_as(&admin)
        .json(&archive_line)
        .await
        .assert_invalid(&["is_active"]);
    db::query!("UPDATE shift_runs SET status = 'demo' WHERE production_line_id = {id}")
        .update()
        .await?;
    app.put(status)
        .acting_as(&admin)
        .json(&disable)
        .await
        .assert_redirect_to(path);
    assert_eq!(
        db::query!("SELECT is_active FROM production_lines WHERE id = {id}")
            .scalar::<bool>()
            .await?,
        Some(false)
    );
    app.put(status)
        .acting_as(&admin)
        .json(&json!({"id":id,"is_active":true}))
        .await
        .assert_redirect_to(path);
    assert_eq!(
        db::query!("SELECT COUNT(*) FROM shift_runs WHERE production_line_id = {id}")
            .scalar::<i64>()
            .await?,
        Some(1)
    );
    app.put(archive)
        .acting_as(&admin)
        .json(&archive_line)
        .await
        .assert_redirect_to(path);
    app.put(status)
        .acting_as(&admin)
        .json(&json!({"id":id,"is_active":true}))
        .await
        .assert_invalid(&["is_active"]);
    app.delete(path)
        .acting_as(&admin)
        .json(&json!({"id":id}))
        .await
        .assert_invalid(&["line"]);
    app.put(archive)
        .acting_as(&admin)
        .json(&json!({"id":id,"archived":false}))
        .await
        .assert_redirect_to(path);
    assert_eq!(
        db::query!("SELECT archived_at IS NULL AND NOT is_active FROM production_lines WHERE id = {id}")
            .scalar::<bool>()
            .await?,
        Some(true)
    );
    app.put(archive).acting_as(&admin).json(&archive_line).await.assert_redirect_to(path);
    let actor = admin.id as i64;
    db::query!("INSERT INTO production_targets (shift_run_id, created_by, start_time, end_time, target_qty)
        SELECT id, {actor}, NOW(), NOW() + INTERVAL '1 hour', 10 FROM shift_runs WHERE production_line_id = {id}").insert().await?;
    db::query!("INSERT INTO hourly_production_logs (shift_run_id, recorded_by, start_time, end_time, target_qty, ok_qty, ng_qty)
        SELECT id, {actor}, NOW(), NOW() + INTERVAL '1 hour', 10, 8, 2 FROM shift_runs WHERE production_line_id = {id}").insert().await?;
    app.delete(path).acting_as(&admin).json(&json!({"id":id,"delete_history":true})).await.assert_redirect_to(path);
    assert_eq!(db::query!("SELECT id FROM production_lines WHERE id = {id}").scalar::<i64>().await?, None);
    app.post(path)
        .acting_as(&admin)
        .json(&json!({"name":"Vacía","code":"EMPTY","staff_ids":[]}))
        .await
        .assert_redirect_to(path);
    let empty = db::query!("SELECT id FROM production_lines WHERE code = 'EMPTY'")
        .scalar::<i64>()
        .await?
        .unwrap();
    app.delete(path)
        .acting_as(&admin)
        .json(&json!({"id":empty}))
        .await
        .assert_redirect_to(path);
    assert_eq!(
        db::query!("SELECT id FROM production_lines WHERE id = {empty}")
            .scalar::<i64>()
            .await?,
        None
    );
    Ok(())
}
