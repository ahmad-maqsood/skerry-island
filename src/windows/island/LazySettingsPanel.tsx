import { createElement, useEffect, useState, type ComponentProps } from "react";
import type { SettingsPanel } from "../settings/SettingsPanel";

let loadedPanel: typeof SettingsPanel | null = null;

/**
 * The settings pages, loaded when first opened: most sessions never open them in the island, and
 * with the separate settings window on they never show here. Not React.lazy: Suspense can hold the
 * content back for a few hundred milliseconds, and the island would resize that much later.
 */
export function LazySettingsPanel(props: ComponentProps<typeof SettingsPanel>) {
  const [panel, setPanel] = useState(() => loadedPanel);

  useEffect(() => {
    if (panel) return;
    let cancelled = false;
    void import("../settings/SettingsPanel")
      .then((module) => {
        loadedPanel = module.SettingsPanel;
        if (!cancelled) setPanel(() => module.SettingsPanel);
      })
      .catch((error) => console.error("Failed to load the settings pages", error));
    return () => { cancelled = true; };
  }, [panel]);

  return panel ? createElement(panel, props) : null;
}
