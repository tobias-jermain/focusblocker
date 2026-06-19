// Sessions screen: define named, timed focus blocks and the rules they apply.

import { useState } from "react";
import { Plus, Timer, Trash2 } from "lucide-react";
import { useFocusStore } from "@/store/focus";
import type { SessionInput } from "@/lib/tauri";

export function SessionsScreen() {
  const { sessions, rules, active, createSession, removeSession } =
    useFocusStore();
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState(60);
  const [ruleIds, setRuleIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggleRule = (id: string) => {
    setRuleIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: SessionInput = {
      name: name.trim(),
      duration_s: Math.max(1, Math.round(minutes)) * 60,
      rule_ids: ruleIds,
    };
    if (!input.name || input.rule_ids.length === 0) {
      setError("Give the session a name and select at least one rule.");
      return;
    }
    try {
      await createSession(input);
      setName("");
      setMinutes(60);
      setRuleIds([]);
    } catch {
      setError("Could not create session.");
    }
  };

  const inputStyle = {
    borderColor: "var(--border)",
    background: "var(--surface)",
    color: "var(--text)",
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Sessions</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
        Named focus blocks that activate a set of rules for a fixed duration.
      </p>

      <form
        onSubmit={handleCreate}
        className="mt-6 flex flex-col gap-4 rounded-2xl border p-6"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <div className="flex flex-col gap-4 sm:flex-row">
          <label className="flex flex-1 flex-col gap-1.5 text-sm">
            <span className="font-medium">Name</span>
            <input
              className="rounded-lg border px-3 py-2 text-sm outline-none focus:border-accent"
              style={inputStyle}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Deep work"
            />
          </label>
          <label className="flex w-32 flex-col gap-1.5 text-sm">
            <span className="font-medium">Minutes</span>
            <input
              type="number"
              min={1}
              className="rounded-lg border px-3 py-2 text-sm outline-none focus:border-accent"
              style={inputStyle}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 text-sm">
          <span className="font-medium">Rules</span>
          {rules.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              No rules yet — add some on the Rules screen first.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {rules.map((rule) => {
                const on = ruleIds.includes(rule.id);
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => toggleRule(rule.id)}
                    className="rounded-full border px-3 py-1 text-xs font-medium transition-colors"
                    style={{
                      borderColor: on ? "var(--color-accent)" : "var(--border)",
                      background: on ? "var(--color-accent)" : "transparent",
                      color: on ? "#fff" : "var(--text)",
                    }}
                  >
                    {rule.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            Create session
          </button>
        </div>
      </form>

      <div className="mt-6 flex flex-col gap-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="flex items-center gap-4 rounded-xl border px-4 py-3"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            <Timer className="h-4 w-4 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{session.name}</div>
              <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                {Math.round(session.duration_s / 60)} min ·{" "}
                {session.rule_ids.length} rule
                {session.rule_ids.length === 1 ? "" : "s"}
              </div>
            </div>
            <button
              onClick={() => removeSession(session.id)}
              disabled={active !== null}
              className="rounded-md p-1.5 transition-colors hover:bg-black/5 disabled:opacity-50 dark:hover:bg-white/5"
              aria-label="Delete session"
            >
              <Trash2 className="h-4 w-4 text-red-500" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
