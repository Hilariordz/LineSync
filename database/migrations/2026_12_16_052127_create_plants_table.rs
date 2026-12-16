use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("plants", |table| {
            table.id();
            table.foreign_id("company_id").references("companies");
            table.string("name");
            table.string("code").unique();
            table.string("address").nullable();
            table.string("timezone").default("America/Monterrey");
            table.boolean("is_active").default(true);
            table.timestamps();
        })
        .await
}