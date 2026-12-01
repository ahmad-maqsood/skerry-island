import type { ReactNode } from "react";
import { SettingsGroup } from "../../components/settings/SettingsGroup.tsx";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow.tsx";
import { useTranslation } from "../../i18n";
import { ModuleSwitchSection } from "../../windows/settings/ModuleSwitchSection.tsx";
import type { IslandSettings } from "../appearance/types.ts";
import { useControlsSettings } from "./useControlsSettings.ts";

export function ControlsSettingsPage({
  islandSettings,
  onIslandSettingsChange,
}: {
  islandSettings: IslandSettings;
  onIslandSettingsChange: (settings: IslandSettings) => void;
}): ReactNode {
  const t = useTranslation();
  const text = t.settings.controls;
  const { settings, updateSettings } = useControlsSettings();
  const rows: { key: "showBrightness" | "showVolume" | "showPowerMode"; title: string }[] = [
    { key: "showBrightness", title: text.showBrightness },
    { key: "showVolume", title: text.showVolume },
    { key: "showPowerMode", title: text.showPowerMode },
  ];
  return (
    <>
      <ModuleSwitchSection
        label={t.settings.modules.controls}
        checked={islandSettings.controlsEnabled}
        onChange={(controlsEnabled) => onIslandSettingsChange({ ...islandSettings, controlsEnabled })}
      />
      {islandSettings.controlsEnabled && (
        <SettingsGroup title={text.visibleGroup} footer={text.hint}>
          {rows.map((row) => (
            <SettingsToggleRow key={row.key} title={row.title} checked={settings[row.key]} onChange={(value) => updateSettings({ [row.key]: value })} />
          ))}
        </SettingsGroup>
      )}
    </>
  );
}
