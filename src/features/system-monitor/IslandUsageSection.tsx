import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { SettingsRow } from "../../components/settings/SettingsRow";
import { useTranslation } from "../../i18n";
import { formatBytes } from "./formatters";
import { useIslandUsage } from "./useIslandUsage";

/** Settings → Advanced: what the island itself costs, so a heavy extra is easy to notice. */
export function IslandUsageSection() {
  const text = useTranslation().settings.islandUsage;
  const { usage, failed } = useIslandUsage();
  const value = (shown: string | undefined) => <span role="status">{shown ?? "…"}</span>;

  return (
    <SettingsGroup title={text.title} footer={failed ? text.unavailable : text.footer}>
      <SettingsRow title={text.memory} description={text.memoryHint} control={value(usage ? formatBytes(usage.memoryBytes) : undefined)} />
      <SettingsRow title={text.cpu} description={text.cpuHint} control={value(usage ? `${usage.cpuPercent.toFixed(1)}%` : undefined)} />
      <SettingsRow title={text.processes} description={text.processesHint} control={value(usage ? String(usage.processCount) : undefined)} />
    </SettingsGroup>
  );
}
