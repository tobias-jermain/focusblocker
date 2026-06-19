use tauri::State;

use crate::db;
use crate::models::{LogEntry, Stats};
use crate::state::AppState;

#[tauri::command]
pub fn list_logs(
    state: State<'_, AppState>,
    limit: Option<i64>,
) -> Result<Vec<LogEntry>, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::list_logs(&conn, limit)
}

#[tauri::command]
pub fn get_stats(state: State<'_, AppState>) -> Result<Stats, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::stats(&conn)
}
