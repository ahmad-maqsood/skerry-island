import type { IslandSettings } from "../../features/appearance/types";
import { appearancePreviewMode } from "./appearancePreview";
import { requestPanelPreview } from "./storage";

/** Props for appearance controls: each change is saved and shown on the part of the island it changes. */
export function useAppearanceRows(settings: IslandSettings, onSettingsChange: (settings: IslandSettings) => void) {
  return {
    settings,
    onSettingsChange: (next: IslandSettings) => {
      onSettingsChange(next);
      const mode = appearancePreviewMode(settings, next);
      if (mode) requestPanelPreview(mode);
    },
  };
}
