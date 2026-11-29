import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow";
import { usePrivacySettings } from "../../features/privacy";
import { useTranslation } from "../../i18n";

/** Collapsed island → Privacy: the microphone and camera dot, which works with every module off. */
export function PrivacySettingsGroup() {
  const text = useTranslation().settings.systemMonitor;
  const privacy = usePrivacySettings();
  return (
    <SettingsGroup title={text.privacyGroup} footer={text.privacyHint}>
      <SettingsToggleRow
        title={text.privacyIndicator}
        description={text.privacyIndicatorDesc}
        checked={privacy.settings.enabled}
        onChange={(enabled) => privacy.updateSettings({ enabled })}
      />
    </SettingsGroup>
  );
}
