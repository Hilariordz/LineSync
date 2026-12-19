use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.foreign_id("plant_id").nullable().references("plants");
        })
        .await?;

    tx.schema()
        .create("user_production_lines", |table| {
            table.foreign_id("user_id").references("users").cascade_on_delete();
            table
                .foreign_id("production_line_id")
                .references("production_lines")
                .cascade_on_delete();
            table.primary(["user_id", "production_line_id"]);
        })
        .await?;

    tx.query(
        "CREATE TABLE profile_photos (
            user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            revision BIGINT NOT NULL DEFAULT 1,
            content_type TEXT NOT NULL,
            image BYTEA NOT NULL
        )",
    )
    .statement()
    .await?;
    Ok(())
}
