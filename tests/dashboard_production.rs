use app::models::User;
use laravel::db;
use laravel::testing::prelude::*;

#[laravel::test]
async fn supervisor_history_uses_the_production_date_and_assigned_lines(app: Application) -> laravel::Result<()> {
    app::seeders::database().await?;
    let user = User::factory().create().await?;
    let id = user.id as i64;
    db::query!(
        "UPDATE users SET plant_id = (SELECT id FROM plants WHERE code = 'MTY-01'),
        role_id = (SELECT id FROM roles WHERE slug = 'supervisor') WHERE id = {id}"
    )
    .update()
    .await?;
    let user = User::find_or_fail(user.id).await?;
    db::query!(
        "INSERT INTO shift_runs (production_line_id, shift_id, production_date, started_at, ended_at, status)
        SELECT l.id, s.id, DATE '2026-12-12', TIMESTAMP '2026-12-12 22:00', TIMESTAMP '2026-12-13 06:00', 'demo'
        FROM production_lines l JOIN shifts s ON s.plant_id = l.plant_id WHERE l.code = 'AVP-01' AND s.code = 'T3'"
    )
    .insert()
    .await?;
    db::query!("INSERT INTO hourly_production_logs (shift_run_id, recorded_by, start_time, end_time, target_qty, ok_qty, ng_qty)
        SELECT id, {id}, TIMESTAMP '2026-12-13 01:00', TIMESTAMP '2026-12-13 02:00', 50, 41, 3 FROM shift_runs
        WHERE production_date = DATE '2026-12-12'").insert().await?;

    let history = "/supervisor/dashboard?date=2026-12-12";
    app.get(history)
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("hourlyProduction", json!([]));
    db::query!(
        "INSERT INTO user_production_lines (user_id, production_line_id)
        SELECT {id}, id FROM production_lines WHERE code = 'AVP-01'"
    )
    .insert()
    .await?;
    app.get(history)
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("productionDate", "2026-12-12")
        .equals("hourlyProduction.0.ok_qty", 41)
        .equals("hourlyProduction.0.ng_qty", 3)
        .equals("hourlyProduction.0.is_demo", true)
        .equals("hourlyProduction.0.is_open", false)
        .equals("hourlyProduction.0.shift_end", "06:00")
        .has("updatedAt");
    app.get("/supervisor/dashboard")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("hourlyProduction", json!([]));
    Ok(())
}
