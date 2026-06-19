// Ticks once per second and returns the seconds remaining until `target`
// (an ISO 8601 timestamp). Clamps at 0.

import { useEffect, useState } from "react";

function secondsUntil(target: string): number {
  const ms = new Date(target).getTime() - Date.now();
  return Math.max(0, Math.floor(ms / 1000));
}

export function useCountdown(target: string | null): number {
  const [remaining, setRemaining] = useState(() =>
    target ? secondsUntil(target) : 0,
  );

  useEffect(() => {
    if (!target) {
      setRemaining(0);
      return;
    }
    setRemaining(secondsUntil(target));
    const id = setInterval(() => setRemaining(secondsUntil(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  return remaining;
}

/** Format a second count as H:MM:SS or M:SS. */
export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
