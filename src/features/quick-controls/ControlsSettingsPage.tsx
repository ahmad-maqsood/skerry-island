import type { ReactNode } from "react";
import { SettingsGroup } from "../../components/settings/SettingsGroup.tsx";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow.tsx";
import { useTranslation } from "../../i18n";
import { ModuleSwitchSection } from "../../windows/settings/ModuleSwitchSection.tsx";
import type { IslandSettings } from "../appearance/types.ts";
import { useControlsSettings } from "./useControlsSettings.ts";
import type { ControlsSettings } from "./types.ts";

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
  const rows: { key: keyof ControlsSettings; title: string }[] = [
    { key: "showWifi", title: text.showWifi },
    { key: "showBluetooth", title: text.showBluetooth },
    { key: "showNightLight", title: text.showNightLight },
    { key: "showBatterySaver", title: text.showBatterySaver },
    { key: "showMute", title: text.showMute },
    { key: "showBattery", title: text.showBattery },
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
