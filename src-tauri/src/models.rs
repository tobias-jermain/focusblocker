//! Shared data types serialized across the Tauri IPC boundary. Field names and
//! shapes mirror the TypeScript interfaces in `src/lib/tauri.ts`.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Rule {
    pub id: String,
    pub name: String,
    /// "website" or "app". Stored in the `type` column; `kind` avoids the Rust
    /// keyword while serializing as `type` for the frontend.
    #[serde(rename = "type")]
    pub kind: String,
    pub target: String,
    pub subdomains: Vec<String>,
    pub exceptions: Vec<String>,
    pub enabled: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RuleInput {
    pub name: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub target: String,
    pub subdomains: Vec<String>,
    pub exceptions: Vec<String>,
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Session {
    pub id: String,
    pub name: String,
    pub duration_s: i64,
    pub rule_ids: Vec<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SessionInput {
    pub name: String,
    pub duration_s: i64,
    pub rule_ids: Vec<String>,
}

/// A running session, held in memory by the backend for the session's lifetime.
#[derive(Debug, Clone, Serialize)]
pub struct ActiveSession {
    pub session: Session,
    pub started_at: String,
    /// start + 5 minutes — the earliest the session may be stopped.
    pub unlock_at: String,
    pub ends_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogEntry {
    pub id: String,
    pub rule_id: Option<String>,
    pub event: String,
    pub detail: Option<String>,
    pub occurred_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Stats {
    pub blocks_today: i64,
    pub sessions_this_week: i64,
    pub top_blocked_domain: Option<String>,
}
