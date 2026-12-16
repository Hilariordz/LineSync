use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("shifts", |table| {
            table.id();
            table.foreign_id("plant_id").constrained();
            table.string("name");
            table.string("code");
            table.time("start_time");
            table.time("end_time");
            table.boolean("is_active").default(true);
            table.timestamps();

            table.unique(["plant_id", "code"])
                .name("shifts_plant_code_unique");
        })
        .await
}