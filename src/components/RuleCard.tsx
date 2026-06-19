// A row in the Rules list: shows the rule name + target, a Radix switch to
// enable/disable, and edit/delete actions.

import * as Switch from "@radix-ui/react-switch";
import { Globe, Pencil, Trash2 } from "lucide-react";
import type { Rule } from "@/lib/tauri";

interface RuleCardProps {
  rule: Rule;
  disabled?: boolean;
  onToggle: (enabled: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function RuleCard({
  rule,
  disabled,
  onToggle,
  onEdit,
  onDelete,
}: RuleCardProps) {
  const subtitle =
    rule.subdomains.length > 0 ? rule.subdomains.join(", ") : rule.target;

  return (
    <div
      className="flex items-center gap-4 rounded-xl border px-4 py-3"
      style={{ borderColor: "var(--border)", background: "var(--surface)" }}
    >
      <Globe className="h-4 w-4 shrink-0 text-accent" />

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{rule.name}</div>
        <div
          className="truncate font-mono text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          {subtitle}
        </div>
      </div>

      <Switch.Root
        checked={rule.enabled}
        onCheckedChange={onToggle}
        disabled={disabled}
        className="relative h-5 w-9 shrink-0 rounded-full bg-black/15 transition-colors data-[state=checked]:bg-accent disabled:opacity-50 dark:bg-white/15"
        aria-label={`Toggle ${rule.name}`}
      >
        <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-4" />
      </Switch.Root>

      <div className="flex items-center gap-1">
        <button
          onClick={onEdit}
          disabled={disabled}
          className="rounded-md p-1.5 transition-colors hover:bg-black/5 disabled:opacity-50 dark:hover:bg-white/5"
          aria-label="Edit rule"
        >
          <Pencil className="h-4 w-4" style={{ color: "var(--text-muted)" }} />
        </button>
        <button
          onClick={onDelete}
          disabled={disabled}
          className="rounded-md p-1.5 transition-colors hover:bg-black/5 disabled:opacity-50 dark:hover:bg-white/5"
          aria-label="Delete rule"
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </button>
      </div>
    </div>
  );
}
