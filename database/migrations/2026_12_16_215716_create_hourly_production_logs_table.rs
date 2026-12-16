use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("hourly_production_logs", |table| {
            table.id();

            table.foreign_id("shift_run_id")
                .references("shift_runs");

            table.foreign_id("recorded_by")
                .references("users");

            table.timestamp("start_time");
            table.timestamp("end_time");

            table.integer("target_qty");
            table.integer("ok_qty");
            table.integer("ng_qty");
            table.integer("downtime_minutes").default(0);

            table.text("comments").nullable();
            table.string("champion").nullable();

            table.timestamps();

            table.unique(["shift_run_id", "start_time"])
                .name("hourly_logs_shift_start_unique");
        })
        .await?;

    tx.query(
        "ALTER TABLE hourly_production_logs
         ADD CONSTRAINT hourly_logs_valid_quantities
         CHECK (
             target_qty >= 0
             AND ok_qty >= 0
             AND ng_qty >= 0
             AND downtime_minutes >= 0
         ),
         ADD CONSTRAINT hourly_logs_valid_time
         CHECK (
             end_time > start_time
             AND downtime_minutes * INTERVAL '1 minute'
                 <= end_time - start_time
         )"
    )
    .statement()
    .await?;

    Ok(())
}