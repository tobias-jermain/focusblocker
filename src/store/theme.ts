// Theme store: dark/light mode with system-preference detection.
// Persists the user's explicit choice to localStorage; falls back to the OS
// preference when no choice has been made.

import { create } from "zustand";

export type ThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "focus.theme";

function systemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolve(mode: ThemeMode): boolean {
  return mode === "system" ? systemPrefersDark() : mode === "dark";
}

function apply(mode: ThemeMode) {
  document.documentElement.classList.toggle("dark", resolve(mode));
}

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Wire up initial class + listen for OS changes while in system mode. */
  init: () => () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: (localStorage.getItem(STORAGE_KEY) as ThemeMode) || "system",

  setMode: (mode) => {
    localStorage.setItem(STORAGE_KEY, mode);
    apply(mode);
    set({ mode });
  },

  init: () => {
    apply(get().mode);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (get().mode === "system") apply("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  },
}));
