//! Shared, managed application state: the database connection and the
//! in-memory active session.

use std::sync::Mutex;

use rusqlite::Connection;

use crate::models::ActiveSession;

/// The mandatory delay before a running session can be stopped (CLAUDE.md).
pub const UNLOCK_DELAY_SECONDS: i64 = 5 * 60;

pub struct AppState {
    pub db: Mutex<Connection>,
    pub active: Mutex<Option<ActiveSession>>,
}

impl AppState {
    pub fn new(conn: Connection) -> Self {
        Self {
            db: Mutex::new(conn),
            active: Mutex::new(None),
        }
    }
}
