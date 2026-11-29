import { SettingsChoice } from "../../components/settings/SettingsChoice";
import { SettingsRow } from "../../components/settings/SettingsRow";
import { SettingsSliderRow } from "../../components/settings/SettingsSliderRow";
import { useTranslation } from "../../i18n";
import { TUCK_EDGE_HEIGHT } from "./settingsLimits";
import type { IslandSettings, TuckStyle } from "./types";

/**
 * Behavior → Tucked appearance: how the tucked island looks (its rim, a short line, or nothing)
 * and how much of it the rim leaves showing. It sits under the tuck group so that everything about
 * tucking is on one page. It is still an appearance setting, so presets and reset include it. Clicking "tuck to the top" tucks it too, so it is
 * offered with auto-tuck off. Each change shows the island tucked.
 */
export function TuckLookRows({ settings, onSettingsChange, onPreviewTuck }: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
  onPreviewTuck: () => void;
}) {
  const t = useTranslation();
  const expand = t.settings.expand;
  const update = (patch: Partial<IslandSettings>) => {
    onSettingsChange({ ...settings, ...patch });
    onPreviewTuck();
  };
  const tuckStyles: { value: TuckStyle; label: string }[] = (["edge", "line", "hidden"] as const).map((value) => ({
    value,
    label: expand.tuckStyles[value],
  }));
  return (
    <>
      <SettingsRow
        title={expand.tuckStyle}
        control={
          <SettingsChoice
            value={settings.tuckStyle}
            options={tuckStyles}
            ariaLabel={expand.tuckStyle}
            onChange={(tuckStyle) => update({ tuckStyle })}
          />
        }
      />
      {settings.tuckStyle === "edge" && (
        <SettingsSliderRow indent title={expand.tuckEdgeHeight} value={settings.tuckEdgeHeight}
          min={TUCK_EDGE_HEIGHT.min} max={TUCK_EDGE_HEIGHT.max} step={1}
          defaultValue={TUCK_EDGE_HEIGHT.default} resetLabel={t.settings.layout.resetToDefault}
          format={(value) => `${value}px`} commitOnRelease
          onChange={(tuckEdgeHeight) => update({ tuckEdgeHeight })} />
      )}
    </>
  );
}
