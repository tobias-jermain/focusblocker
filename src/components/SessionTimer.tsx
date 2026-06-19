// The active-session panel: large countdown, the rules in effect, and a stop
// button that is locked until the 5-minute unlock window has passed.

import { Lock, Square } from "lucide-react";
import type { ActiveSession } from "@/lib/tauri";
import { formatDuration, useCountdown } from "@/hooks/useCountdown";

interface SessionTimerProps {
  active: ActiveSession;
  onStop: () => void;
}

export function SessionTimer({ active, onStop }: SessionTimerProps) {
  const remaining = useCountdown(active.ends_at);
  const untilUnlock = useCountdown(active.unlock_at);
  const locked = untilUnlock > 0;

  return (
    <div
      className="rounded-2xl border p-8 text-center"
      style={{ borderColor: "var(--border)", background: "var(--surface)" }}
    >
      <div className="text-sm font-medium" style={{ color: "var(--text-muted)" }}>
        {active.session.name}
      </div>

      <div className="mt-3 font-mono text-6xl font-semibold tracking-tight tabular-nums">
        {formatDuration(remaining)}
      </div>

      <div className="mt-6 flex justify-center">
        {locked ? (
          <div
            className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm"
            style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
          >
            <Lock className="h-4 w-4" />
            Unlocks in {formatDuration(untilUnlock)}
          </div>
        ) : (
          <button
            onClick={onStop}
            className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ borderColor: "var(--border)" }}
          >
            <Square className="h-4 w-4" />
            Stop session
          </button>
        )}
      </div>
    </div>
  );
}
