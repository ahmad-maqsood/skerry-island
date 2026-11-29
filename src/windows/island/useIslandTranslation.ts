import { useTranslationEnabled } from "../../features/translation/useTranslationEnabled";
import { useTranslationIslandShortcut } from "../../features/translation/useTranslationIslandShortcut";
import { useCallback } from "react";
import type { IslandMode, IslandPage } from "./types";

/**
 * Where translation opens from the island: its page on the island. Covers the header's
 * translation capsule and the global shortcut.
 */
export function useIslandTranslation(
  enabled: boolean,
  mode: IslandMode,
  page: IslandPage,
  openIslandPage: (page: IslandPage) => void,
  collapseIsland: () => void,
) {
  useTranslationEnabled(enabled);

  const openTranslator = useCallback(() => openIslandPage("translation"), [openIslandPage]);

  // The shortcut toggles the page.
  useTranslationIslandShortcut(enabled, () => {
    if (mode === "expanded" && page === "translation") collapseIsland();
    else openIslandPage("translation");
  });

  return { openTranslator };
}
