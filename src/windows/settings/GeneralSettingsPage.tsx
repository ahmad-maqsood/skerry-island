import type { LocaleCode } from "../../i18n";
import { BehaviorSettingsSection } from "../../features/appearance/BehaviorSettingsSection";
import type { IslandSettings } from "../../features/appearance/types";
import { useLaunchAtStartup } from "./useLaunchAtStartup";
import { ConfigTransferSection } from "../../features/config-transfer/ConfigTransferSection";
import { TrayIconRow } from "./TrayIconRow";
import { IslandTabsGroup } from "./IslandTabsGroup";
import type { SystemNotificationsController } from "../../features/messages/system-notifications/useSystemNotifications";

/**
 * Settings → General: the app as a whole (docs/design/settings.md): startup and language, which
 * tabs the island has, and backup and transfer. How the island behaves is on the Behavior page.
 */
export function GeneralSettingsPage({
  locale,
  settings,
  detachedSettings,
  systemNotifications,
  onLocaleChange,
  onSettingsChange,
  onDetachedSettingsChange,
}: {
  locale: LocaleCode;
  settings: IslandSettings;
  detachedSettings: boolean;
  systemNotifications: SystemNotificationsController;
  onLocaleChange: (locale: LocaleCode) => void;
  onSettingsChange: (settings: IslandSettings) => void;
  onDetachedSettingsChange: (detached: boolean) => void;
}) {
  const [launchAtStartup, updateLaunchAtStartup, launchAtStartupError] = useLaunchAtStartup();

  return (
    <>
      <BehaviorSettingsSection
        launchAtStartup={launchAtStartup}
        launchAtStartupError={launchAtStartupError}
        locale={locale}
        detachedSettings={detachedSettings}
        onDetachedSettingsChange={onDetachedSettingsChange}
        onLaunchAtStartupChange={updateLaunchAtStartup}
        onLocaleChange={onLocaleChange}
      >
        <TrayIconRow />
      </BehaviorSettingsSection>
      <IslandTabsGroup settings={settings} onSettingsChange={onSettingsChange} systemNotifications={systemNotifications} />
      <ConfigTransferSection />
    </>
  );
}
