// Add / edit dialog for a website rule. Controlled inputs only (no refs).
// For v0.1 only website rules are supported (app/firewall rules are v0.2).

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { Rule, RuleInput } from "@/lib/tauri";

interface RuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing rule when editing; undefined when adding. */
  rule?: Rule;
  onSubmit: (input: RuleInput) => Promise<void>;
}

// Newline / comma separated list -> trimmed string array.
function parseList(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function RuleDialog({
  open,
  onOpenChange,
  rule,
  onSubmit,
}: RuleDialogProps) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [subdomains, setSubdomains] = useState("");
  const [exceptions, setExceptions] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form whenever the dialog opens (for a new rule or an edit).
  useEffect(() => {
    if (!open) return;
    setName(rule?.name ?? "");
    setTarget(rule?.target ?? "");
    setSubdomains(rule?.subdomains.join("\n") ?? "");
    setExceptions(rule?.exceptions.join("\n") ?? "");
    setError(null);
  }, [open, rule]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        type: "website",
        target: target.trim(),
        subdomains: parseList(subdomains),
        exceptions: parseList(exceptions),
        enabled: rule?.enabled ?? true,
      });
      onOpenChange(false);
    } catch (err) {
      setError(typeof err === "string" ? err : "Could not save rule.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-accent";
  const inputStyle = {
    borderColor: "var(--border)",
    background: "var(--surface)",
    color: "var(--text)",
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 w-[440px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-6"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-base font-semibold">
              {rule ? "Edit rule" : "Add rule"}
            </Dialog.Title>
            <Dialog.Close
              className="rounded-md p-1 hover:bg-black/5 dark:hover:bg-white/5"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Name</span>
              <input
                className={inputClass}
                style={inputStyle}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Social media"
                required
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Domain</span>
              <input
                className={`${inputClass} font-mono`}
                style={inputStyle}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="youtube.com"
                required
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Subdomains to block</span>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                One per line. Leave empty to block the bare domain and its www.
              </span>
              <textarea
                className={`${inputClass} h-20 resize-none font-mono`}
                style={inputStyle}
                value={subdomains}
                onChange={(e) => setSubdomains(e.target.value)}
                placeholder={"shorts.youtube.com"}
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Allow (exceptions)</span>
              <textarea
                className={`${inputClass} h-16 resize-none font-mono`}
                style={inputStyle}
                value={exceptions}
                onChange={(e) => setExceptions(e.target.value)}
                placeholder={"music.youtube.com"}
              />
            </label>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="mt-1 flex justify-end gap-2">
              <Dialog.Close
                type="button"
                className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
              >
                Cancel
              </Dialog.Close>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save rule"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
