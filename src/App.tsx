// Root component: initialises theme + app state, then renders the router.

import { useEffect } from "react";
import { RouterProvider } from "@tanstack/react-router";
import { router } from "@/router";
import { useFocusStore } from "@/store/focus";
import { useThemeStore } from "@/store/theme";

export function App() {
  const initStore = useFocusStore((s) => s.init);
  const initTheme = useThemeStore((s) => s.init);

  useEffect(() => {
    const cleanup = initTheme();
    void initStore();
    return cleanup;
  }, [initStore, initTheme]);

  return <RouterProvider router={router} />;
}
