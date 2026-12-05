import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow";
import { ClockColorRows } from "./clock/ClockColorRows";
import { ClockSizeRow } from "./clock/ClockSizeRow";
import { FocusLengthRows } from "./focus/FocusLengthRows";
import { useTranslation } from "../../i18n";
import { useWidgets } from "./useWidgets";

/** Settings → Advanced → Widgets: small movable windows on the desktop, each off until switched on. */
export function WidgetsSettingsSection() {
  const text = useTranslation().settings.widgets;
  const { state, error, toggle } = useWidgets();

  return (
    <SettingsGroup title={text.title} footer={text.footer} collapsible badge={state && Object.values(state).some(Boolean) ? text.badgeOn : undefined}>
      <SettingsToggleRow
        title={text.clock}
        description={<>{text.clockHint}{error ? <><br /><span role="status">{error}</span></> : null}</>}
        checked={state?.clock ?? false}
        disabled={!state}
        onChange={(enabled) => void toggle("clock", enabled)}
      />
      {state?.clock && <ClockSizeRow />}
      {state?.clock && <ClockColorRows />}
      <SettingsToggleRow
        title={text.focus}
        description={text.focusHint}
        checked={state?.focus ?? false}
        disabled={!state}
        onChange={(enabled) => void toggle("focus", enabled)}
      />
      {state?.focus && <FocusLengthRows />}
    </SettingsGroup>
  );
}
