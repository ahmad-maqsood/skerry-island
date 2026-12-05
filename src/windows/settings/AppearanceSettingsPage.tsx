import { useState } from "react";
import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { useTranslation } from "../../i18n";
import { CollapsedDimensionRows } from "../../features/appearance/CollapsedDimensionRows";
import { ColorSettingsSection } from "../../features/appearance/ColorSettingsSection";
import { AppearancePresetSection } from "../../features/appearance/AppearancePresetSection";
import { IslandCornerRows } from "../../features/appearance/IslandCornerRows";
import { IslandPreview } from "../../features/appearance/IslandPreview";
import { isFloatingShape } from "../../features/appearance/islandShape";
import { IslandShapeRow } from "../../features/appearance/IslandShapeRow";
import {
  CollapsedScaleRow, ExpandedScaleRow, FontRows, MaterialRows, OpacityRow, PageButtonsRow, SchemeRow,
} from "../../features/appearance/StyleRows";
import { TopEdgeShoulderRows } from "../../features/appearance/TopEdgeShoulderRows";
import type { IslandSettings } from "../../features/appearance/types";
import { useAppearanceRows } from "./useAppearanceRows";

/**
 * Settings → Appearance (docs/design/settings.md): how the island looks, one kind of setting per
 * group: a preview; the theme; colours; the font; every size; every corner; and last the
 * whole-look presets. The font and corner groups start folded. What the collapsed island shows is on
 * its own page.
 */
export function AppearanceSettingsPage({
  settings,
  onSettingsChange,
}: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
}) {
  const t = useTranslation();
  const text = t.settings.appearance;
  const [expandedScalePreview, setExpandedScalePreview] = useState<number | null>(null);
  const [fontSizePreview, setFontSizePreview] = useState<number | null>(null);
  const rows = useAppearanceRows(settings, onSettingsChange);
  return (
    <>
      <IslandPreview settings={{
        ...settings,
        expandedScale: expandedScalePreview ?? settings.expandedScale,
        islandFontPercent: fontSizePreview ?? settings.islandFontPercent,
      }} />
      <SettingsGroup title={text.themeTitle}>
        <IslandShapeRow {...rows} />
        <SchemeRow {...rows} />
        <MaterialRows {...rows} />
        <OpacityRow {...rows} />
        <PageButtonsRow {...rows} />
      </SettingsGroup>
      <ColorSettingsSection {...rows} />
      <SettingsGroup collapsible title={text.textSizeTitle}>
        <FontRows {...rows} onFontSizePreview={setFontSizePreview} />
      </SettingsGroup>
      <SettingsGroup title={text.sizeTitle} footer={text.collapsedDimensions.hint}>
        <CollapsedScaleRow {...rows} />
        <ExpandedScaleRow {...rows} onExpandedScalePreview={setExpandedScalePreview} />
        <CollapsedDimensionRows settings={settings} onChange={rows.onSettingsChange} />
      </SettingsGroup>
      <SettingsGroup collapsible title={text.cornersTitle}>
        <IslandCornerRows settings={settings} onChange={rows.onSettingsChange} />
        {!isFloatingShape(settings.islandShape) && <TopEdgeShoulderRows settings={settings} onChange={rows.onSettingsChange} />}
      </SettingsGroup>
      <AppearancePresetSection {...rows} />
    </>
  );
}
