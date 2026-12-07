import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow";
import { useTranslation } from "../../i18n";
import { setMemoryOptimization, useMemoryOptimization } from "./useMemoryOptimization";

/** Settings → Advanced → Memory optimization: one switch that trades a few extras for less RAM and CPU. */
export function MemoryOptimizationSettingsSection() {
  const text = useTranslation().settings.memoryOptimization;
  const enabled = useMemoryOptimization();
  return (
    <SettingsGroup title={text.title} footer={text.footer}>
      <SettingsToggleRow
        title={text.enable}
        description={text.enableHint}
        checked={enabled}
        onChange={setMemoryOptimization}
      />
    </SettingsGroup>
  );
}
