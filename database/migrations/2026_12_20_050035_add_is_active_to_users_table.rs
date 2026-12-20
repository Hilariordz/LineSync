use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.query(
        "ALTER TABLE users
         ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE"
    )
    .statement()
    .await?;

    Ok(())
}