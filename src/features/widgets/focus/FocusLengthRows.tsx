import { SettingsNumberRow } from "../../../components/settings/SettingsNumberRow";
import { useTranslation } from "../../../i18n";
import { LENGTH_LIMITS } from "./model";
import { useFocusLengths } from "./useFocusLengths";

/** Settings → Advanced → Widgets: the focus widget's lengths, typed or stepped. */
export function FocusLengthRows() {
  const text = useTranslation().settings.widgets;
  const [lengths, setLengths] = useFocusLengths();

  return (
    <>
      <SettingsNumberRow indent title={text.focusLength} unit={text.focusMinutes} value={lengths.focus} {...LENGTH_LIMITS.focus}
        onChange={(focus) => setLengths({ ...lengths, focus })} />
      <SettingsNumberRow indent title={text.breakLength} unit={text.focusMinutes} value={lengths.break} {...LENGTH_LIMITS.break}
        onChange={(minutes) => setLengths({ ...lengths, break: minutes })} />
    </>
  );
}
