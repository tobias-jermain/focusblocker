//! Tauri IPC command handlers. Each command is a thin layer over `db.rs` /
//! `hosts.rs` and returns `Result<T, String>` at the boundary.

pub mod logs;
pub mod rules;
pub mod sessions;

use crate::elevation;

#[tauri::command]
pub fn is_elevated() -> bool {
    elevation::is_elevated()
}
