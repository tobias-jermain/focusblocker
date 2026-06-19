//! The single point of database access (CLAUDE.md: no raw SQL anywhere else).
//! Wraps a rusqlite connection; all queries live here as typed functions.

use std::path::PathBuf;

use chrono::Utc;
use rusqlite::{params, Connection, Row};
use uuid::Uuid;

use crate::models::{LogEntry, Rule, RuleInput, Session, SessionInput, Stats};

/// `%APPDATA%\Focus\focus.db`, creating the directory if needed.
pub fn db_path() -> Result<PathBuf, String> {
    let base = std::env::var("APPDATA").map_err(|_| "APPDATA is not set".to_string())?;
    let dir = PathBuf::from(base).join("Focus");
    std::fs::create_dir_all(&dir).map_err(|e| format!("could not create data dir: {e}"))?;
    Ok(dir.join("focus.db"))
}

pub fn open() -> Result<Connection, String> {
    let conn = Connection::open(db_path()?).map_err(|e| e.to_string())?;
    // WAL for concurrent read/write (blueprint §3.4). execute_batch tolerates
    // the row that `PRAGMA journal_mode` returns.
    conn.execute_batch("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;")
        .map_err(|e| e.to_string())?;
    migrate(&conn)?;
    Ok(conn)
}

fn migrate(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        r#"
        CREATE TABLE IF NOT EXISTS rules (
            id          TEXT PRIMARY KEY,
            name        TEXT NOT NULL,
            type        TEXT NOT NULL CHECK(type IN ('website', 'app')),
            target      TEXT NOT NULL,
            subdomains  TEXT NOT NULL DEFAULT '[]',
            exceptions  TEXT NOT NULL DEFAULT '[]',
            enabled     INTEGER NOT NULL DEFAULT 1,
            created_at  TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            id          TEXT PRIMARY KEY,
            name        TEXT NOT NULL,
            duration_s  INTEGER NOT NULL,
            rule_ids    TEXT NOT NULL DEFAULT '[]',
            created_at  TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS logs (
            id          TEXT PRIMARY KEY,
            rule_id     TEXT,
            event       TEXT NOT NULL CHECK(event IN ('blocked', 'session_start', 'session_end')),
            detail      TEXT,
            occurred_at TEXT NOT NULL
        );
        "#,
    )
    .map_err(|e| e.to_string())
}

fn now_iso() -> String {
    Utc::now().format("%Y-%m-%dT%H:%M:%SZ").to_string()
}

fn json_to_vec(raw: &str) -> Vec<String> {
    serde_json::from_str(raw).unwrap_or_default()
}

fn vec_to_json(v: &[String]) -> String {
    serde_json::to_string(v).unwrap_or_else(|_| "[]".to_string())
}

// ---- Rules -----------------------------------------------------------------

fn row_to_rule(row: &Row) -> rusqlite::Result<Rule> {
    let subdomains: String = row.get("subdomains")?;
    let exceptions: String = row.get("exceptions")?;
    Ok(Rule {
        id: row.get("id")?,
        name: row.get("name")?,
        kind: row.get("type")?,
        target: row.get("target")?,
        subdomains: json_to_vec(&subdomains),
        exceptions: json_to_vec(&exceptions),
        enabled: row.get::<_, i64>("enabled")? != 0,
        created_at: row.get("created_at")?,
    })
}

pub fn list_rules(conn: &Connection) -> Result<Vec<Rule>, String> {
    let mut stmt = conn
        .prepare("SELECT * FROM rules ORDER BY created_at ASC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_rule)
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}

pub fn get_rule(conn: &Connection, id: &str) -> Result<Rule, String> {
    conn.query_row("SELECT * FROM rules WHERE id = ?1", params![id], row_to_rule)
        .map_err(|e| e.to_string())
}

pub fn insert_rule(conn: &Connection, input: &RuleInput) -> Result<Rule, String> {
    let id = Uuid::new_v4().to_string();
    let created_at = now_iso();
    conn.execute(
        "INSERT INTO rules (id, name, type, target, subdomains, exceptions, enabled, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![
            id,
            input.name,
            input.kind,
            input.target,
            vec_to_json(&input.subdomains),
            vec_to_json(&input.exceptions),
            input.enabled as i64,
            created_at,
        ],
    )
    .map_err(|e| e.to_string())?;
    get_rule(conn, &id)
}

pub fn update_rule(conn: &Connection, id: &str, input: &RuleInput) -> Result<Rule, String> {
    conn.execute(
        "UPDATE rules
         SET name = ?2, type = ?3, target = ?4, subdomains = ?5, exceptions = ?6, enabled = ?7
         WHERE id = ?1",
        params![
            id,
            input.name,
            input.kind,
            input.target,
            vec_to_json(&input.subdomains),
            vec_to_json(&input.exceptions),
            input.enabled as i64,
        ],
    )
    .map_err(|e| e.to_string())?;
    get_rule(conn, id)
}

pub fn set_rule_enabled(conn: &Connection, id: &str, enabled: bool) -> Result<Rule, String> {
    conn.execute(
        "UPDATE rules SET enabled = ?2 WHERE id = ?1",
        params![id, enabled as i64],
    )
    .map_err(|e| e.to_string())?;
    get_rule(conn, id)
}

pub fn delete_rule(conn: &Connection, id: &str) -> Result<(), String> {
    conn.execute("DELETE FROM rules WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

// ---- Sessions --------------------------------------------------------------

fn row_to_session(row: &Row) -> rusqlite::Result<Session> {
    let rule_ids: String = row.get("rule_ids")?;
    Ok(Session {
        id: row.get("id")?,
        name: row.get("name")?,
        duration_s: row.get("duration_s")?,
        rule_ids: json_to_vec(&rule_ids),
        created_at: row.get("created_at")?,
    })
}

pub fn list_sessions(conn: &Connection) -> Result<Vec<Session>, String> {
    let mut stmt = conn
        .prepare("SELECT * FROM sessions ORDER BY created_at ASC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_session)
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}

pub fn get_session(conn: &Connection, id: &str) -> Result<Session, String> {
    conn.query_row(
        "SELECT * FROM sessions WHERE id = ?1",
        params![id],
        row_to_session,
    )
    .map_err(|e| e.to_string())
}

pub fn insert_session(conn: &Connection, input: &SessionInput) -> Result<Session, String> {
    let id = Uuid::new_v4().to_string();
    let created_at = now_iso();
    conn.execute(
        "INSERT INTO sessions (id, name, duration_s, rule_ids, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![
            id,
            input.name,
            input.duration_s,
            vec_to_json(&input.rule_ids),
            created_at,
        ],
    )
    .map_err(|e| e.to_string())?;
    get_session(conn, &id)
}

pub fn delete_session(conn: &Connection, id: &str) -> Result<(), String> {
    conn.execute("DELETE FROM sessions WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Rules referenced by a session, in stored order, skipping any that no longer
/// exist.
pub fn rules_for_session(conn: &Connection, session: &Session) -> Result<Vec<Rule>, String> {
    let mut rules = Vec::new();
    for id in &session.rule_ids {
        if let Ok(rule) = get_rule(conn, id) {
            rules.push(rule);
        }
    }
    Ok(rules)
}

// ---- Logs / stats ----------------------------------------------------------

pub fn insert_log(
    conn: &Connection,
    event: &str,
    rule_id: Option<&str>,
    detail: Option<&str>,
) -> Result<(), String> {
    conn.execute(
        "INSERT INTO logs (id, rule_id, event, detail, occurred_at)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![Uuid::new_v4().to_string(), rule_id, event, detail, now_iso()],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn list_logs(conn: &Connection, limit: Option<i64>) -> Result<Vec<LogEntry>, String> {
    let limit = limit.unwrap_or(100);
    let mut stmt = conn
        .prepare("SELECT * FROM logs ORDER BY occurred_at DESC LIMIT ?1")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![limit], |row| {
            Ok(LogEntry {
                id: row.get("id")?,
                rule_id: row.get("rule_id")?,
                event: row.get("event")?,
                detail: row.get("detail")?,
                occurred_at: row.get("occurred_at")?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}

pub fn stats(conn: &Connection) -> Result<Stats, String> {
    let blocks_today: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM logs
             WHERE event = 'blocked' AND date(occurred_at) = date('now')",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;

    let sessions_this_week: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM logs
             WHERE event = 'session_start' AND occurred_at >= datetime('now', '-7 days')",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;

    let top_blocked_domain: Option<String> = conn
        .query_row(
            "SELECT detail FROM logs
             WHERE event = 'blocked' AND detail IS NOT NULL
             GROUP BY detail ORDER BY COUNT(*) DESC LIMIT 1",
            [],
            |r| r.get(0),
        )
        .ok();

    Ok(Stats {
        blocks_today,
        sessions_this_week,
        top_blocked_domain,
    })
}
