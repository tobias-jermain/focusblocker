// Rules screen: list of website rules with add / edit / toggle / delete.

import { useState } from "react";
import { Plus } from "lucide-react";
import { useFocusStore } from "@/store/focus";
import { RuleCard } from "@/components/RuleCard";
import { RuleDialog } from "@/components/RuleDialog";
import type { Rule, RuleInput } from "@/lib/tauri";

export function RulesScreen() {
  const { rules, active, createRule, editRule, removeRule, setRuleEnabled } =
    useFocusStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Rule | undefined>(undefined);

  // Rules can't be changed while a session holds them.
  const locked = active !== null;

  const openAdd = () => {
    setEditing(undefined);
    setDialogOpen(true);
  };

  const openEdit = (rule: Rule) => {
    setEditing(rule);
    setDialogOpen(true);
  };

  const handleSubmit = async (input: RuleInput) => {
    if (editing) {
      await editRule(editing.id, input);
    } else {
      await createRule(input);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Rules</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Websites Focus blocks when a rule is enabled or a session is running.
          </p>
        </div>
        <button
          onClick={openAdd}
          disabled={locked}
          className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add rule
        </button>
      </div>

      {locked && (
        <p className="mt-4 text-sm text-amber-500">
          A session is running — rules are locked until it ends.
        </p>
      )}

      <div className="mt-6 flex flex-col gap-2">
        {rules.length === 0 ? (
          <div
            className="rounded-xl border border-dashed p-10 text-center text-sm"
            style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
          >
            No rules yet. Add your first website to block.
          </div>
        ) : (
          rules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              disabled={locked}
              onToggle={(enabled) => setRuleEnabled(rule.id, enabled)}
              onEdit={() => openEdit(rule)}
              onDelete={() => removeRule(rule.id)}
            />
          ))
        )}
      </div>

      <RuleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        rule={editing}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
