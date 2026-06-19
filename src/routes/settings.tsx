// Settings screen: theme selection and elevation status. Export/import and the
// custom blocking-page editor are v0.2.

import { Monitor, Moon, ShieldCheck, ShieldAlert, Sun } from "lucide-react";
import { useThemeStore, type ThemeMode } from "@/store/theme";
import { useFocusStore } from "@/store/focus";

const themeOptions: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "System", icon: Monitor },
];

export function SettingsScreen() {
  const { mode, setMode } = useThemeStore();
  const elevated = useFocusStore((s) => s.elevated);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <section className="mt-6">
        <h2 className="text-sm font-medium">Appearance</h2>
        <div className="mt-3 flex gap-2">
          {themeOptions.map(({ mode: m, label, icon: Icon }) => {
            const on = mode === m;
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors"
                style={{
                  borderColor: on ? "var(--color-accent)" : "var(--border)",
                  color: on ? "var(--color-accent)" : "var(--text)",
                }}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-medium">Permissions</h2>
        <div
          className="mt-3 flex items-start gap-3 rounded-xl border p-4"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          {elevated ? (
            <>
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
              <div>
                <div className="text-sm font-medium">Running as administrator</div>
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  Focus can edit the Windows hosts file to block websites.
                </p>
              </div>
            </>
          ) : (
            <>
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <div className="text-sm font-medium">Not elevated</div>
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  Restart Focus as administrator so it can edit the hosts file.
                  Right-click the app and choose “Run as administrator”.
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      <p className="mt-8 text-xs" style={{ color: "var(--text-muted)" }}>
        Focus v0.1 — local only. No cloud, no telemetry.
      </p>
    </div>
  );
}
