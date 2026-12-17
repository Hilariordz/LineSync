use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("production_targets", |table| {
            table.id();

            table.foreign_id("shift_run_id")
                .references("shift_runs");

            table.foreign_id("created_by")
                .references("users");

            table.timestamp("start_time");
            table.timestamp("end_time");

            table.integer("target_qty");
            table.text("notes").nullable();

            table.timestamps();

            table.unique(["shift_run_id", "start_time"])
                .name("production_targets_shift_start_unique");
        })
        .await?;

    tx.query(
        "ALTER TABLE production_targets
         ADD CONSTRAINT production_targets_valid_quantity
         CHECK (target_qty >= 0),
         ADD CONSTRAINT production_targets_valid_time
         CHECK (end_time > start_time)"
    )
    .statement()
    .await?;

    Ok(())
}