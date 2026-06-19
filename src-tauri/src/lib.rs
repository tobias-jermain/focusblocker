//! Focus backend: assembles the Tauri app — opens the database, starts the
//! local blocking-page server, and registers every IPC command.

mod commands;
mod db;
mod elevation;
mod hosts;
mod models;
mod server;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let conn = db::open().expect("failed to open database");

    // Clear any Focus hosts block left over from a previous crash so the user
    // never starts up still blocked from a session that no longer exists.
    // Ignored if not elevated — the UI surfaces that separately.
    let _ = hosts::clear();

    tauri::Builder::default()
        .manage(AppState::new(conn))
        .setup(|_app| {
            // Serve the blocking page on 127.0.0.1:7878.
            tauri::async_runtime::spawn(server::run());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::is_elevated,
            commands::rules::list_rules,
            commands::rules::add_rule,
            commands::rules::update_rule,
            commands::rules::toggle_rule,
            commands::rules::delete_rule,
            commands::sessions::list_sessions,
            commands::sessions::add_session,
            commands::sessions::delete_session,
            commands::sessions::start_session,
            commands::sessions::stop_session,
            commands::sessions::get_active_session,
            commands::logs::list_logs,
            commands::logs::get_stats,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Focus");
}
