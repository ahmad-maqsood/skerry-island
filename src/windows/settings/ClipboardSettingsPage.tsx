import { ClipboardSettingsSection } from "../../features/clipboard/ClipboardSettingsSection";
import { useClipboardSettings } from "../../features/clipboard/useClipboardSettings";
import type { IslandSettings } from "../../features/appearance/types";
import { useTranslation } from "../../i18n";
import { ModuleSwitchSection } from "./ModuleSwitchSection";
import { ClipboardStorageRows } from "../../features/clipboard/ClipboardStorageRows";
import { ShelfSettingsGroup } from "./ShelfSettingsGroup";
import { useLaunchAtStartup } from "./useLaunchAtStartup";

/** Settings → Clipboard & files: clipboard history (switch, images, length), then the file shelf. */
export function ClipboardSettingsPage({
  settings,
  onSettingsChange,
}: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
}) {
  const t = useTranslation();
  const [clipboardSettings, updateClipboardSettings, recoveredFromBackup] = useClipboardSettings();
  const [launchAtStartup] = useLaunchAtStartup();

  return (
    <>
      <ModuleSwitchSection
        label={t.settings.modules.clipboard}
        checked={clipboardSettings.enabled}
        onChange={(enabled) => updateClipboardSettings({ ...clipboardSettings, enabled })}
      />
      {clipboardSettings.enabled && !launchAtStartup && (
        <div className="clipboard-storage__warning" role="note">
          {t.settings.clipboard.startupHint}
        </div>
      )}
      {clipboardSettings.enabled && (
        <ClipboardSettingsSection
          clipboardSettings={clipboardSettings}
          onClipboardSettingsChange={updateClipboardSettings}
          visibleRows={settings.clipboardVisibleRows}
          onVisibleRowsChange={(clipboardVisibleRows) => onSettingsChange({ ...settings, clipboardVisibleRows })}
          detached={settings.clipboardDetached}
          onDetachedChange={(clipboardDetached) => onSettingsChange({ ...settings, clipboardDetached })}
          closeOnBlur={settings.clipboardCloseOnBlur}
          onCloseOnBlurChange={(clipboardCloseOnBlur) => onSettingsChange({ ...settings, clipboardCloseOnBlur })}
        />
      )}
      {clipboardSettings.enabled && <ClipboardStorageRows recoveredFromBackup={recoveredFromBackup} />}
      <ShelfSettingsGroup settings={settings} onSettingsChange={onSettingsChange} />
    </>
  );
}
