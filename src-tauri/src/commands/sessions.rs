use chrono::{DateTime, Duration, Utc};
use tauri::State;

use crate::db;
use crate::hosts;
use crate::models::{ActiveSession, Session, SessionInput};
use crate::state::{AppState, UNLOCK_DELAY_SECONDS};

fn iso(dt: DateTime<Utc>) -> String {
    dt.format("%Y-%m-%dT%H:%M:%SZ").to_string()
}

fn parse(ts: &str) -> Result<DateTime<Utc>, String> {
    DateTime::parse_from_rfc3339(ts)
        .map(|dt| dt.with_timezone(&Utc))
        .map_err(|e| format!("bad timestamp '{ts}': {e}"))
}

#[tauri::command]
pub fn list_sessions(state: State<'_, AppState>) -> Result<Vec<Session>, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::list_sessions(&conn)
}

#[tauri::command]
pub fn add_session(state: State<'_, AppState>, input: SessionInput) -> Result<Session, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::insert_session(&conn, &input)
}

#[tauri::command]
pub fn delete_session(state: State<'_, AppState>, id: String) -> Result<(), String> {
    // Don't allow deleting the session that is currently running.
    let active = state.active.lock().map_err(|_| "active lock poisoned")?;
    if active.as_ref().map(|a| a.session.id == id).unwrap_or(false) {
        return Err("That session is currently running.".into());
    }
    drop(active);

    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::delete_session(&conn, &id)
}

#[tauri::command]
pub fn start_session(state: State<'_, AppState>, id: String) -> Result<ActiveSession, String> {
    // Lock order across all session commands: active, then db.
    let mut active = state.active.lock().map_err(|_| "active lock poisoned")?;
    if active.is_some() {
        return Err("A session is already running.".into());
    }

    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    let session = db::get_session(&conn, &id)?;
    let rules = db::rules_for_session(&conn, &session)?;

    let domains = hosts::domains_for_rules(&rules);
    hosts::apply(&domains)?;

    let now = Utc::now();
    let ends_at = now + Duration::seconds(session.duration_s);
    let unlock_at = now + Duration::seconds(UNLOCK_DELAY_SECONDS.min(session.duration_s));

    db::insert_log(&conn, "session_start", None, Some(&session.name))?;
    drop(conn);

    let started = ActiveSession {
        session,
        started_at: iso(now),
        unlock_at: iso(unlock_at),
        ends_at: iso(ends_at),
    };
    *active = Some(started.clone());
    Ok(started)
}

#[tauri::command]
pub fn stop_session(state: State<'_, AppState>) -> Result<(), String> {
    let mut active = state.active.lock().map_err(|_| "active lock poisoned")?;
    let current = active.as_ref().ok_or("No session is running.")?;

    let unlock_at = parse(&current.unlock_at)?;
    let remaining = (unlock_at - Utc::now()).num_seconds();
    if remaining > 0 {
        let mins = (remaining + 59) / 60;
        return Err(format!(
            "Session is locked for another {mins} minute(s) before it can be stopped."
        ));
    }

    let name = current.session.name.clone();
    hosts::clear()?;

    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::insert_log(&conn, "session_end", None, Some(&name))?;
    drop(conn);

    *active = None;
    Ok(())
}

#[tauri::command]
pub fn get_active_session(
    state: State<'_, AppState>,
) -> Result<Option<ActiveSession>, String> {
    let mut active = state.active.lock().map_err(|_| "active lock poisoned")?;

    let Some(current) = active.as_ref() else {
        return Ok(None);
    };

    // Auto-finalize a session whose time is up.
    if parse(&current.ends_at)? <= Utc::now() {
        let name = current.session.name.clone();
        hosts::clear()?;
        let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
        db::insert_log(&conn, "session_end", None, Some(&name))?;
        drop(conn);
        *active = None;
        return Ok(None);
    }

    Ok(active.clone())
}
