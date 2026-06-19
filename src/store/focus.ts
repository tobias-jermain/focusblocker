// Central Zustand store for Focus app state: rules, sessions, the active
// session, and dashboard stats. All mutations go through the typed Tauri
// wrappers in lib/tauri.ts — the store never calls invoke() directly itself
// beyond those wrappers.

import { create } from "zustand";
import * as api from "@/lib/tauri";
import type {
  ActiveSession,
  Rule,
  RuleInput,
  Session,
  SessionInput,
  Stats,
} from "@/lib/tauri";

interface FocusState {
  rules: Rule[];
  sessions: Session[];
  active: ActiveSession | null;
  stats: Stats | null;
  elevated: boolean;
  loading: boolean;
  error: string | null;

  // Bootstrap: load everything from the backend.
  init: () => Promise<void>;
  refreshActive: () => Promise<void>;

  // Rules
  createRule: (input: RuleInput) => Promise<void>;
  editRule: (id: string, input: RuleInput) => Promise<void>;
  removeRule: (id: string) => Promise<void>;
  setRuleEnabled: (id: string, enabled: boolean) => Promise<void>;

  // Sessions
  createSession: (input: SessionInput) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  beginSession: (id: string) => Promise<void>;
  endSession: () => Promise<void>;
}

function message(e: unknown): string {
  return typeof e === "string" ? e : e instanceof Error ? e.message : String(e);
}

export const useFocusStore = create<FocusState>((set) => ({
  rules: [],
  sessions: [],
  active: null,
  stats: null,
  elevated: false,
  loading: false,
  error: null,

  init: async () => {
    set({ loading: true, error: null });
    try {
      const [rules, sessions, active, stats, elevated] = await Promise.all([
        api.listRules(),
        api.listSessions(),
        api.getActiveSession(),
        api.getStats(),
        api.isElevated(),
      ]);
      set({ rules, sessions, active, stats, elevated, loading: false });
    } catch (e) {
      set({ error: message(e), loading: false });
    }
  },

  refreshActive: async () => {
    try {
      const active = await api.getActiveSession();
      set({ active });
    } catch (e) {
      set({ error: message(e) });
    }
  },

  createRule: async (input) => {
    try {
      const rule = await api.addRule(input);
      set((s) => ({ rules: [...s.rules, rule] }));
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },

  editRule: async (id, input) => {
    try {
      const updated = await api.updateRule(id, input);
      set((s) => ({ rules: s.rules.map((r) => (r.id === id ? updated : r)) }));
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },

  removeRule: async (id) => {
    try {
      await api.deleteRule(id);
      set((s) => ({ rules: s.rules.filter((r) => r.id !== id) }));
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },

  setRuleEnabled: async (id, enabled) => {
    try {
      const updated = await api.toggleRule(id, enabled);
      set((s) => ({ rules: s.rules.map((r) => (r.id === id ? updated : r)) }));
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },

  createSession: async (input) => {
    try {
      const session = await api.addSession(input);
      set((s) => ({ sessions: [...s.sessions, session] }));
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },

  removeSession: async (id) => {
    try {
      await api.deleteSession(id);
      set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) }));
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },

  beginSession: async (id) => {
    try {
      const active = await api.startSession(id);
      set({ active });
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },

  endSession: async () => {
    try {
      await api.stopSession();
      const stats = await api.getStats();
      set({ active: null, stats });
    } catch (e) {
      set({ error: message(e) });
      throw e;
    }
  },
}));
