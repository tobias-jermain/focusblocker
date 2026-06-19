use tauri::State;

use crate::db;
use crate::models::{Rule, RuleInput};
use crate::state::AppState;

#[tauri::command]
pub fn list_rules(state: State<'_, AppState>) -> Result<Vec<Rule>, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::list_rules(&conn)
}

#[tauri::command]
pub fn add_rule(state: State<'_, AppState>, input: RuleInput) -> Result<Rule, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::insert_rule(&conn, &input)
}

#[tauri::command]
pub fn update_rule(
    state: State<'_, AppState>,
    id: String,
    input: RuleInput,
) -> Result<Rule, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::update_rule(&conn, &id, &input)
}

#[tauri::command]
pub fn toggle_rule(
    state: State<'_, AppState>,
    id: String,
    enabled: bool,
) -> Result<Rule, String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::set_rule_enabled(&conn, &id, enabled)
}

#[tauri::command]
pub fn delete_rule(state: State<'_, AppState>, id: String) -> Result<(), String> {
    let conn = state.db.lock().map_err(|_| "db lock poisoned")?;
    db::delete_rule(&conn, &id)
}
