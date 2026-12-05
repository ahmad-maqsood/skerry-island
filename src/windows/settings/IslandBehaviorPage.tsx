import { useTranslation } from "../../i18n";
import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { ExpandRows, GameModeRow, PositionRows, TuckRows } from "../../features/appearance/IslandBehaviorRows";
import { KeepVisibleRows } from "../../features/appearance/KeepVisibleRows";
import { TuckLookRows } from "../../features/appearance/TuckLookRows";
import type { IslandSettings } from "../../features/appearance/types";
import { requestIslandPositionReset, requestPanelPreview } from "./storage";
import { HideShortcutGroup } from "./HideShortcutGroup";

/**
 * Settings → Behavior (docs/design/settings.md): what the island does, most used first: opening and
 * closing; the position; everything about tucking to the edge, split into when it tucks and how it
 * looks tucked; the minimize shortcut; and game mode. The rarely changed groups start folded.
 */
export function IslandBehaviorPage({
  settings,
  onSettingsChange,
}: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
}) {
  const t = useTranslation();
  const rows = { settings, onSettingsChange };

  return (
    <>
      <SettingsGroup title={t.settings.expand.title}>
        <ExpandRows {...rows} />
      </SettingsGroup>
      <SettingsGroup collapsible title={t.settings.position.title} footer={settings.positionLocked ? undefined : t.settings.position.moveHint}>
        <PositionRows {...rows} onResetPosition={requestIslandPositionReset} />
      </SettingsGroup>
      <SettingsGroup title={t.settings.expand.tuckTitle} footer={settings.autoTuck ? t.settings.keepVisible.hint : undefined}>
        <TuckRows {...rows} />
        <KeepVisibleRows {...rows} />
      </SettingsGroup>
      <SettingsGroup collapsible title={t.settings.expand.tuckLookTitle}>
        <TuckLookRows {...rows} onPreviewTuck={() => requestPanelPreview("tucked")} />
      </SettingsGroup>
      <HideShortcutGroup settings={settings} />
      <SettingsGroup collapsible title={t.settings.layout.gameTitle}>
        <GameModeRow {...rows} />
      </SettingsGroup>
    </>
  );
}
