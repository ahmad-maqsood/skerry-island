import { SettingsNotice } from "../../components/settings/SettingsNotice";
import { LiveWallpaperSettingsSection } from "../../features/live-wallpaper/LiveWallpaperSettingsSection";
import { MemoryOptimizationSettingsSection } from "../../features/memory-optimization";
import { WidgetsSettingsSection } from "../../features/widgets/WidgetsSettingsSection";
import { useTranslation } from "../../i18n";

/** Settings → Advanced: optional extras that cost resources, so each starts switched off. */
export function AdvancedSettingsPage() {
  const text = useTranslation().settings.advanced;
  return (
    <>
      <MemoryOptimizationSettingsSection />
      <SettingsNotice title={text.resourceNoticeTitle}>{text.resourceNotice}</SettingsNotice>
      <LiveWallpaperSettingsSection />
      <WidgetsSettingsSection />
    </>
  );
}
