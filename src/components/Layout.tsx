// App shell: a fixed sidebar with primary navigation and the routed content
// area. Uses TanStack Router's <Link> for active-state styling.

import { Link, Outlet } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ListChecks,
  Timer,
  Settings as SettingsIcon,
  ShieldAlert,
} from "lucide-react";
import { useFocusStore } from "@/store/focus";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/rules", label: "Rules", icon: ListChecks },
  { to: "/sessions", label: "Sessions", icon: Timer },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function Layout() {
  const elevated = useFocusStore((s) => s.elevated);

  return (
    <div className="flex h-full">
      <aside
        className="flex w-56 shrink-0 flex-col border-r px-3 py-5"
        style={{ borderColor: "var(--border)", background: "var(--surface-muted)" }}
      >
        <div className="mb-6 px-2">
          <span className="text-lg font-semibold tracking-tight">Focus</span>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              activeProps={{ className: "bg-accent/10 text-accent" }}
              activeOptions={{ exact: to === "/" }}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>

        {!elevated && (
          <div
            className="mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs"
            style={{ borderColor: "var(--border)" }}
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <span style={{ color: "var(--text-muted)" }}>
              Not running as admin. Restart as administrator to edit the hosts
              file.
            </span>
          </div>
        )}
      </aside>

      <main className="flex-1 overflow-y-auto px-8 py-7">
        <Outlet />
      </main>
    </div>
  );
}
