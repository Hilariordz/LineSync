use laravel::db;
use laravel::db::seeder;

#[seeder]
pub async fn shifts() -> laravel::Result<()> {
    db::query!(
        "INSERT INTO shifts
        (plant_id, name, code, start_time, end_time,
         is_active, created_at, updated_at)
        SELECT p.id, s.name, s.code, s.start_time,
               s.end_time, true, NOW(), NOW()
        FROM plants p
        CROSS JOIN (
            VALUES
            ('Matutino', 'T1', TIME '06:00', TIME '14:00'),
            ('Vespertino', 'T2', TIME '14:00', TIME '22:00'),
            ('Nocturno', 'T3', TIME '22:00', TIME '06:00')
        ) AS s(name, code, start_time, end_time)
        WHERE p.code = 'MTY-01'
        ON CONFLICT (plant_id, code) DO NOTHING"
    )
    .insert()
    .await?;

    Ok(())
}