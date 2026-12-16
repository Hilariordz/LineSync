use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("shift_runs", |table| {
            table.foreign_id("production_line_id")
                .references("production_lines");

            table.foreign_id("shift_id")
                .references("shifts");

            table.foreign_id("leader_id")
                .nullable()
                .references("users");

            table.date("production_date");
            table.timestamp("started_at").nullable();
            table.timestamp("ended_at").nullable();

            table.string("status").default("scheduled");

            table.unique(["production_line_id", "shift_id", "production_date"])
                .name("shift_runs_line_shift_date_unique");
        })
        .await
}