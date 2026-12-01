import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { SettingsChoice } from "../../components/settings/SettingsChoice";
import { SettingsRow } from "../../components/settings/SettingsRow";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow";
import { useTranslation } from "../../i18n";
import type { PixelCatCall } from "./model";
import { setPixelCatSettings, usePixelCat } from "./usePixelCat";

/** `onShown` runs when the cat is switched on, so the page can turn the time off in its place. */
export function PixelCatSettingsGroup({ onShown }: { onShown?: () => void }) {
  const { settings } = usePixelCat();
  const t = useTranslation().pixelCat;
  return (
    <SettingsGroup title={t.title}>
      <SettingsToggleRow
        title={t.show}
        description={t.description}
        checked={settings.enabled}
        onChange={(enabled) => {
          setPixelCatSettings({ ...settings, enabled });
          if (enabled) onShown?.();
        }}
      />
      {/* Its own switch: it does not touch the time, and works with the bar's cat on or off. */}
      <SettingsToggleRow
        title={t.showExpanded}
        description={t.descriptionExpanded}
        checked={settings.expanded}
        onChange={(expanded) => setPixelCatSettings({ ...settings, expanded })}
      />
      {/* The dog lives on the open island's floor, so it follows that switch but keeps its own setting. */}
      <SettingsToggleRow
        title={t.showDog}
        description={t.descriptionDog}
        checked={settings.dog}
        disabled={!settings.expanded}
        onChange={(dog) => setPixelCatSettings({ ...settings, dog })}
      />
      {settings.expanded && settings.dog && (
        <SettingsRow
          title={t.callTitle}
          description={t.descriptionCall}
          indent
          control={<SettingsChoice<PixelCatCall>
            value={settings.call}
            ariaLabel={t.callGroup}
            options={[{ value: "cat", label: t.callCat }, { value: "dog", label: t.callDog }, { value: "both", label: t.callBoth }]}
            onChange={(call) => setPixelCatSettings({ ...settings, call })}
          />}
        />
      )}
      <SettingsToggleRow
        title={t.stillWithSystem}
        description={t.descriptionStillWithSystem}
        checked={settings.stillWithSystem}
        onChange={(stillWithSystem) => setPixelCatSettings({ ...settings, stillWithSystem })}
      />
    </SettingsGroup>
  );
}
