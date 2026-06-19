// Typed wrappers around every Tauri IPC command.
//
// Convention (CLAUDE.md): components never call `invoke()` directly — they go
// through these wrappers. Field names mirror the snake_case DB columns so the
// serde payloads from Rust map 1:1 with no translation layer.

import { invoke } from "@tauri-apps/api/core";

export type RuleType = "website" | "app";

export interface Rule {
  id: string;
  name: string;
  type: RuleType;
  /** Domain (website) or .exe path (app). */
  target: string;
  /** Subdomains to block, e.g. ["shorts.youtube.com"]. */
  subdomains: string[];
  /** Subdomains to explicitly allow, e.g. ["music.youtube.com"]. */
  exceptions: string[];
  enabled: boolean;
  created_at: string;
}

export interface Session {
  id: string;
  name: string;
  duration_s: number;
  rule_ids: string[];
  created_at: string;
}

/** A session that is currently running (held in the Rust backend). */
export interface ActiveSession {
  session: Session;
  /** ISO 8601 UTC timestamp when the session was started. */
  started_at: string;
  /** ISO 8601 UTC timestamp when rules may be disabled (start + 5 min). */
  unlock_at: string;
  /** ISO 8601 UTC timestamp when the session completes. */
  ends_at: string;
}

export type LogEvent = "blocked" | "session_start" | "session_end";

export interface LogEntry {
  id: string;
  rule_id: string | null;
  event: LogEvent;
  detail: string | null;
  occurred_at: string;
}

export interface Stats {
  blocks_today: number;
  sessions_this_week: number;
  top_blocked_domain: string | null;
}

/** Payload for creating or editing a rule (id/created_at assigned in Rust). */
export interface RuleInput {
  name: string;
  type: RuleType;
  target: string;
  subdomains: string[];
  exceptions: string[];
  enabled: boolean;
}

export interface SessionInput {
  name: string;
  duration_s: number;
  rule_ids: string[];
}

// ---- Rules -----------------------------------------------------------------

export function listRules(): Promise<Rule[]> {
  return invoke("list_rules");
}

export function addRule(input: RuleInput): Promise<Rule> {
  return invoke("add_rule", { input });
}

export function updateRule(id: string, input: RuleInput): Promise<Rule> {
  return invoke("update_rule", { id, input });
}

export function deleteRule(id: string): Promise<void> {
  return invoke("delete_rule", { id });
}

export function toggleRule(id: string, enabled: boolean): Promise<Rule> {
  return invoke("toggle_rule", { id, enabled });
}

// ---- Sessions --------------------------------------------------------------

export function listSessions(): Promise<Session[]> {
  return invoke("list_sessions");
}

export function addSession(input: SessionInput): Promise<Session> {
  return invoke("add_session", { input });
}

export function deleteSession(id: string): Promise<void> {
  return invoke("delete_session", { id });
}

export function startSession(id: string): Promise<ActiveSession> {
  return invoke("start_session", { id });
}

/** Stop the active session. Fails before the 5-minute unlock window. */
export function stopSession(): Promise<void> {
  return invoke("stop_session");
}

export function getActiveSession(): Promise<ActiveSession | null> {
  return invoke("get_active_session");
}

// ---- Stats / logs ----------------------------------------------------------

export function getStats(): Promise<Stats> {
  return invoke("get_stats");
}

export function listLogs(limit?: number): Promise<LogEntry[]> {
  return invoke("list_logs", { limit: limit ?? null });
}

// ---- Elevation -------------------------------------------------------------

/** Whether the app is running with the admin rights needed to edit hosts. */
export function isElevated(): Promise<boolean> {
  return invoke("is_elevated");
}
