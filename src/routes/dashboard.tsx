// Dashboard: active session (or a quick-start picker) plus today's stats.

import { useState } from "react";
import { Ban, CalendarCheck, Play, TrendingUp } from "lucide-react";
import { useFocusStore } from "@/store/focus";
import { StatCard } from "@/components/StatCard";
import { SessionTimer } from "@/components/SessionTimer";

export function DashboardScreen() {
  const { active, sessions, stats, beginSession, endSession } = useFocusStore();
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);

  const handleStart = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await beginSession(selected);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
        Start a focus session or check today's activity.
      </p>

      <div className="mt-6">
        {active ? (
          <SessionTimer active={active} onStop={endSession} />
        ) : (
          <div
            className="flex flex-col gap-3 rounded-2xl border p-6 sm:flex-row sm:items-center"
            style={{
              borderColor: "var(--border)",
              background: "var(--surface)",
            }}
          >
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:border-accent"
              style={{
                borderColor: "var(--border)",
                background: "var(--surface)",
                color: "var(--text)",
              }}
            >
              <option value="">Choose a session…</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {Math.round(s.duration_s / 60)} min
                </option>
              ))}
            </select>
            <button
              onClick={handleStart}
              disabled={!selected || busy}
              className="flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Start session
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Blocks today"
          value={stats?.blocks_today ?? 0}
          icon={Ban}
        />
        <StatCard
          label="Sessions this week"
          value={stats?.sessions_this_week ?? 0}
          icon={CalendarCheck}
        />
        <StatCard
          label="Top blocked"
          value={stats?.top_blocked_domain ?? "—"}
          icon={TrendingUp}
        />
      </div>
    </div>
  );
}
