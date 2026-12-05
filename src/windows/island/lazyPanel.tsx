import { createElement, useEffect, useState, type Attributes, type ReactNode } from "react";

/**
 * A page panel that is fetched the first time it is opened, so a session that never opens it never
 * loads or parses its code. Once fetched, opening it again renders it at once. Like
 * LazySettingsPanel this is not React.lazy: Suspense can hold the content back for a few hundred
 * milliseconds, and the island would resize that much later. Call it once per panel, at module level.
 */
export function lazyPanel<Props extends object>(importPanel: () => Promise<(props: Props) => ReactNode>) {
  let loaded: ((props: Props) => ReactNode) | null = null;
  const load = async () => (loaded ??= await importPanel());

  return function LazyPanel(props: Props) {
    const [panel, setPanel] = useState(() => loaded);

    useEffect(() => {
      if (panel) return;
      let cancelled = false;
      void load()
        .then((component) => {
          if (!cancelled) setPanel(() => component);
        })
        .catch((error) => console.error("Failed to load an island page", error));
      return () => { cancelled = true; };
    }, [panel]);

    return panel ? createElement(panel, props as Props & Attributes) : null;
  };
}
