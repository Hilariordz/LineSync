use laravel::auth::Authenticated;
use laravel::db;
use laravel::prelude::Query;
use laravel::time::civil::Date;
use laravel::inertia::{self, Page, props};
use serde_json::{Value, json};

use crate::http::handlers::profile_photo;
use crate::models::User;

#[derive(laravel::db::FromRow, serde::Serialize)]
struct ProductionLine {
    id: i64,
    name: String,
    code: String,
    plant: String,
}

#[derive(laravel::db::FromRow, serde::Serialize)]
struct AdminStats {
    total_users: i64,
    active_lines: i64,
    active_shifts: i64,
    total_supervisors: i64,
}

#[derive(laravel::db::FromRow, serde::Serialize)]
struct RoleDistribution {
    name: String,
    slug: String,
    total: i64,
}

#[derive(laravel::db::FromRow, serde::Serialize)]
struct LineOverview {
    id: i64,
    name: String,
    code: String,
    is_active: bool,
    supervisors: i64,
    leaders: i64,
}

pub async fn get_dashboard_scope(user: &User) -> laravel::Result<Value> {
    let id = user.id as i64;

    let lines = db::query!(
        "SELECT
            l.id,
            l.name,
            l.code,
            p.name AS plant
        FROM production_lines l
        JOIN plants p ON p.id = l.plant_id
        JOIN users u ON u.plant_id = p.id
        JOIN roles r ON r.id = u.role_id
        WHERE u.id = {id}
        AND l.is_active = true
        AND p.is_active = true
        AND (
            r.slug = 'admin'
            OR (
                r.slug IN ('supervisor', 'leader')
                AND EXISTS (
                    SELECT 1
                    FROM user_production_lines a
                    WHERE a.user_id = u.id
                    AND a.production_line_id = l.id
                )
            )
        )
        ORDER BY l.name, l.id"
    )
    .select_as::<ProductionLine>()
    .await?;

    let allow_all = db::query!(
        "SELECT EXISTS (
            SELECT 1
            FROM users u
            JOIN roles r ON r.id = u.role_id
            WHERE u.id = {id}
            AND r.slug IN ('admin', 'supervisor')
        )"
    )
    .scalar::<bool>()
    .await?
    .unwrap_or(false);

    Ok(json!({
        "lines": lines,
        "allowAll": allow_all
    }))
}

async fn get_admin_stats(user: &User) -> laravel::Result<AdminStats> {
    let id = user.id as i64;

    let stats = db::query!(
        "WITH current_plant AS (
            SELECT p.id
            FROM plants p
            JOIN users u ON u.plant_id = p.id
            JOIN roles r ON r.id = u.role_id
            WHERE u.id = {id}
            AND r.slug = 'admin'
            AND p.is_active = true
        )
        SELECT
            (
                SELECT COUNT(*)
                FROM users
                WHERE plant_id IN (SELECT id FROM current_plant)
            ) AS total_users,
            (
                SELECT COUNT(*)
                FROM production_lines
                WHERE plant_id IN (SELECT id FROM current_plant)
                AND is_active = true
            ) AS active_lines,
            (
                SELECT COUNT(*)
                FROM shifts
                WHERE plant_id IN (SELECT id FROM current_plant)
                AND is_active = true
            ) AS active_shifts,
            (
                SELECT COUNT(*)
                FROM users u
                JOIN roles r ON r.id = u.role_id
                WHERE u.plant_id IN (SELECT id FROM current_plant)
                AND r.slug = 'supervisor'
            ) AS total_supervisors"
    )
    .select_as::<AdminStats>()
    .await?;

    stats
        .into_iter()
        .next()
        .ok_or_else(|| laravel::abort(500))
}

async fn get_role_distribution(
    user: &User,
) -> laravel::Result<Vec<RoleDistribution>> {
    let id = user.id as i64;

    let roles = db::query!(
        "SELECT
            r.name,
            r.slug,
            COUNT(u.id) AS total
        FROM roles r
        LEFT JOIN users u ON u.role_id = r.id
        AND u.plant_id IN (
            SELECT p.id
            FROM plants p
            JOIN users current_user_data
                ON current_user_data.plant_id = p.id
            JOIN roles current_role_data
                ON current_role_data.id = current_user_data.role_id
            WHERE current_user_data.id = {id}
            AND current_role_data.slug = 'admin'
            AND p.is_active = true
        )
        WHERE r.slug IN ('admin', 'supervisor', 'leader')
        GROUP BY r.id, r.name, r.slug
        ORDER BY r.id"
    )
    .select_as::<RoleDistribution>()
    .await?;

    Ok(roles)
}

async fn get_line_overview(
    user: &User,
) -> laravel::Result<Vec<LineOverview>> {
    let id = user.id as i64;

    let lines = db::query!(
        "SELECT
            l.id,
            l.name,
            l.code,
            l.is_active,
            COUNT(DISTINCT assigned_user.id)
                FILTER (WHERE assigned_role.slug = 'supervisor')
                AS supervisors,
            COUNT(DISTINCT assigned_user.id)
                FILTER (WHERE assigned_role.slug = 'leader')
                AS leaders
        FROM production_lines l
        JOIN plants p ON p.id = l.plant_id
        JOIN users current_user_data
            ON current_user_data.plant_id = p.id
        JOIN roles current_role_data
            ON current_role_data.id = current_user_data.role_id
        LEFT JOIN user_production_lines a
            ON a.production_line_id = l.id
        LEFT JOIN users assigned_user
            ON assigned_user.id = a.user_id
            AND assigned_user.plant_id = p.id
        LEFT JOIN roles assigned_role
            ON assigned_role.id = assigned_user.role_id
        WHERE current_user_data.id = {id}
        AND current_role_data.slug = 'admin'
        AND p.is_active = true
        AND l.archived_at IS NULL
        GROUP BY l.id, l.name, l.code, l.is_active
        ORDER BY l.is_active DESC, l.name"
    )
    .select_as::<LineOverview>()
    .await?;

    Ok(lines)
}

#[laravel::query]
pub struct ProductionFilter {
    date: Option<Date>,
}

#[derive(laravel::db::FromRow, serde::Serialize)]
struct HourlyProduction {
    line_id: i64,
    shift_run_id: i64,
    shift_name: String,
    production_date: String,
    shift_start: String,
    shift_end: String,
    is_open: bool,
    is_demo: bool,
    start_time: Option<String>,
    end_time: Option<String>,
    target_qty: i64,
    ok_qty: i64,
    ng_qty: i64,
    downtime_minutes: i64,
    recorded: bool,
}

async fn get_hourly_production(
    user: &User,
    date: Option<Date>,
) -> laravel::Result<Vec<HourlyProduction>> {
    let id = user.id as i64;

    let production = db::query!(
        "WITH current_runs AS (
            SELECT
                sr.id,
                sr.production_line_id,
                sr.production_date,
                s.name AS shift_name,
                TO_CHAR(s.start_time, 'HH24:MI') AS shift_start,
                TO_CHAR(s.end_time, 'HH24:MI') AS shift_end,
                sr.ended_at IS NULL AS is_open,
                sr.status = 'demo' AS is_demo
            FROM shift_runs sr
            JOIN production_lines l
                ON l.id = sr.production_line_id
            JOIN plants p
                ON p.id = l.plant_id
            JOIN shifts s
                ON s.id = sr.shift_id
                AND s.plant_id = p.id
            JOIN users u
                ON u.plant_id = p.id
            JOIN roles r
                ON r.id = u.role_id
            WHERE u.id = {id}
            AND (r.slug = 'admin' OR (r.slug = 'supervisor' AND EXISTS (
                SELECT 1 FROM user_production_lines a
                WHERE a.user_id = u.id AND a.production_line_id = l.id
            )))
            AND p.is_active = true
            AND l.is_active = true
            AND sr.started_at IS NOT NULL
            AND CASE WHEN {date}::date IS NULL THEN sr.ended_at IS NULL
                     ELSE sr.production_date = {date}::date END
        ),
        hourly_blocks AS (
            SELECT
                t.shift_run_id,
                t.start_time
            FROM production_targets t
            JOIN current_runs cr ON cr.id = t.shift_run_id

            UNION

            SELECT
                h.shift_run_id,
                h.start_time
            FROM hourly_production_logs h
            JOIN current_runs cr ON cr.id = h.shift_run_id
        )
        SELECT
            cr.production_line_id AS line_id,
            cr.id AS shift_run_id,
            cr.shift_name, cr.shift_start, cr.shift_end, cr.is_open, cr.is_demo,
            cr.production_date::text AS production_date,
            TO_CHAR(b.start_time, 'YYYY-MM-DD HH24:MI') AS start_time,
            TO_CHAR(
                COALESCE(h.end_time, t.end_time),
                'YYYY-MM-DD HH24:MI'
            ) AS end_time,
            COALESCE(h.target_qty, t.target_qty, 0)::bigint AS target_qty,
            COALESCE(h.ok_qty, 0)::bigint AS ok_qty,
            COALESCE(h.ng_qty, 0)::bigint AS ng_qty,
            COALESCE(h.downtime_minutes, 0)::bigint AS downtime_minutes,
            (h.id IS NOT NULL) AS recorded
        FROM current_runs cr
        LEFT JOIN hourly_blocks b
            ON b.shift_run_id = cr.id
        LEFT JOIN production_targets t
            ON t.shift_run_id = cr.id
            AND t.start_time = b.start_time
        LEFT JOIN hourly_production_logs h
            ON h.shift_run_id = cr.id
            AND h.start_time = b.start_time
        ORDER BY b.start_time, cr.production_line_id"
    )
    .select_as::<HourlyProduction>()
    .await?;

    Ok(production)
}

pub async fn admin(
    user: Authenticated<User>,
    Query(filter): Query<ProductionFilter>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;
    let scope = get_dashboard_scope(&user).await?;
    let stats = get_admin_stats(&user).await?;
    let roles = get_role_distribution(&user).await?;
    let lines = get_line_overview(&user).await?;
    let production = get_hourly_production(&user, filter.date).await?;

    Ok(inertia::render("Admin/Dashboard", props! {
        title => "Administración",
        dashboardScope => scope,
        stats => stats,
        roleDistribution => roles,
        lineOverview => lines,
        hourlyProduction => production,
        productionDate => filter.date,
        updatedAt => laravel::now().timestamp().to_string(),
        auth => json!({
            "id": user.id,
            "photo": photo,
            "name": &user.name,
            "email": &user.email,
            "role": "Administrador",
            "slug": "admin"
        })
    }))
}

pub async fn supervisor(
    user: Authenticated<User>,
    Query(filter): Query<ProductionFilter>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;
    let scope = get_dashboard_scope(&user).await?;

    let production = get_hourly_production(&user, filter.date).await?;

    Ok(inertia::render("Supervisor/Dashboard", props! {
        title => "Supervisión de producción",
        dashboardScope => scope,
        hourlyProduction => production,
        productionDate => filter.date,
        updatedAt => laravel::now().timestamp().to_string(),
        auth => json!({
            "id": user.id,
            "photo": photo,
            "name": &user.name,
            "email": &user.email,
            "role": "Supervisor",
            "slug": "supervisor"
        })
    }))
}

pub async fn leader(
    user: Authenticated<User>,
) -> laravel::Result<Page> {
    let photo = profile_photo::url(&user).await?;
    let scope = get_dashboard_scope(&user).await?;

    Ok(inertia::render("Leader/Dashboard", props! {
        title => "Captura de producción",
        dashboardScope => scope,
        auth => json!({
            "id": user.id,
            "photo": photo,
            "name": &user.name,
            "email": &user.email,
            "role": "Líder de línea",
            "slug": "leader"
        })
    }))
}