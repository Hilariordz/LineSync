use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("production_lines", |table| {
            table.id();
            table.string("name");
            table.string("code").unique();
            table.text("description").nullable();
            table.boolean("is_active").default(true);
            table.timestamps();
        })
        .await
}