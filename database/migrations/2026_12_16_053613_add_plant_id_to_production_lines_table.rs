use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("production_lines", |table| {
            table.foreign_id("plant_id").nullable().constrained();
        })
        .await
}