use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.query(
        "ALTER TABLE production_lines ADD COLUMN archived_at TIMESTAMP,
        ADD CONSTRAINT archived_lines_are_inactive CHECK (archived_at IS NULL OR NOT is_active)",
    )
    .statement()
    .await?;
    Ok(())
}
