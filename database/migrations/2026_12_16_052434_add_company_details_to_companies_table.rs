use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("companies", |table| {
            table.string("name");
            table.string("slug").unique();
            table.string("logo").nullable();
            table.boolean("is_active").default(true);
        })
        .await
}