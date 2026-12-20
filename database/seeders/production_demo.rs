use laravel::db;
use laravel::db::seeder;

#[seeder]
pub async fn production_demo() -> laravel::Result<()> {
    db::query!(
        "WITH demo_run AS (
            INSERT INTO shift_runs (
                production_line_id,
                shift_id,
                leader_id,
                production_date,
                started_at,
                status,
                created_at,
                updated_at
            )
            SELECT
                l.id,
                s.id,
                u.id,
                (NOW() AT TIME ZONE p.timezone)::date,
                (NOW() AT TIME ZONE p.timezone)::date
                    + TIME '06:00',
                'demo',
                NOW(),
                NOW()
            FROM production_lines l
            JOIN plants p ON p.id = l.plant_id
            JOIN shifts s ON s.plant_id = p.id
            JOIN users u ON u.plant_id = p.id
            JOIN user_production_lines a
                ON a.user_id = u.id
                AND a.production_line_id = l.id
            WHERE l.code = 'AVP-01'
            AND p.code = 'MTY-01'
            AND u.email = 'leader@linesync.test'
            AND s.is_active = true
            AND l.is_active = true
            AND p.is_active = true
            AND NOT EXISTS (
                SELECT 1
                FROM shift_runs existing
                WHERE existing.production_line_id = l.id
                AND existing.started_at IS NOT NULL
                AND existing.ended_at IS NULL
            )
            ORDER BY s.start_time, s.id
            LIMIT 1
            ON CONFLICT (
                production_line_id,
                shift_id,
                production_date
            ) DO NOTHING
            RETURNING id, started_at, leader_id, production_line_id
        ),
        demo_data (
            hour_index,
            target_qty,
            ok_qty,
            ng_qty,
            downtime_minutes,
            comments,
            champion
        ) AS (
            VALUES
                (0, 100, 86, 3, 10, 'Operarios no titulares', NULL),
                (1, 110, 115, 2, 0, NULL, NULL),
                (2, 110, 98, 12, 5, 'Falla EOL', 'MTTO'),
                (3, 110, 121, 4, 0, NULL, NULL),
                (4, 75, 47, 15, 10, 'Falla de posición de motor', 'MTTO'),
                (5, 110, 116, 3, 0, NULL, NULL),
                (6, 110, NULL, NULL, NULL, NULL, NULL),
                (7, 110, NULL, NULL, NULL, NULL, NULL)
        ),
        inserted_targets AS (
            INSERT INTO production_targets (
                shift_run_id,
                created_by,
                start_time,
                end_time,
                target_qty,
                notes,
                created_at,
                updated_at
            )
            SELECT
                r.id,
                u.id,
                r.started_at + d.hour_index * INTERVAL '1 hour',
                r.started_at + (d.hour_index + 1) * INTERVAL '1 hour',
                d.target_qty,
                'LineSync demo',
                NOW(),
                NOW()
            FROM demo_run r
            JOIN production_lines l ON l.id = r.production_line_id
            JOIN users u ON u.plant_id = l.plant_id
            CROSS JOIN demo_data d
            WHERE u.email = 'supervisor@linesync.test'
            ON CONFLICT (shift_run_id, start_time) DO NOTHING
            RETURNING shift_run_id, start_time
        )
        INSERT INTO hourly_production_logs (
            shift_run_id,
            recorded_by,
            start_time,
            end_time,
            target_qty,
            ok_qty,
            ng_qty,
            downtime_minutes,
            comments,
            champion,
            created_at,
            updated_at
        )
        SELECT
            r.id,
            r.leader_id,
            r.started_at + d.hour_index * INTERVAL '1 hour',
            r.started_at + (d.hour_index + 1) * INTERVAL '1 hour',
            d.target_qty,
            d.ok_qty,
            d.ng_qty,
            d.downtime_minutes,
            d.comments,
            d.champion,
            NOW(),
            NOW()
        FROM demo_run r
        CROSS JOIN demo_data d
        JOIN inserted_targets t
            ON t.shift_run_id = r.id
            AND t.start_time = r.started_at
                + d.hour_index * INTERVAL '1 hour'
        WHERE d.ok_qty IS NOT NULL
        ON CONFLICT (shift_run_id, start_time) DO NOTHING"
    )
    .insert()
    .await?;

    Ok(())
}