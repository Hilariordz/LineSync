use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("shift_runs", |table| {
            table.id();
            table.timestamps();
        })
        .await
}
