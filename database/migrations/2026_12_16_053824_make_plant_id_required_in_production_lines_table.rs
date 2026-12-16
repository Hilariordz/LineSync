use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.query(
        "ALTER TABLE production_lines
         ALTER COLUMN plant_id SET NOT NULL"
    )
    .statement()
    .await?;

    Ok(())
}