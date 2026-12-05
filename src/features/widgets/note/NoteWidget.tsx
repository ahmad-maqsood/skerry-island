import { useTranslation } from "../../../i18n";
import { WidgetCard } from "../WidgetCard";
import { NoteField } from "./NoteField";

/** The pinned note on the desktop. It is written right there, or in the island (Todos → Notes) or in Settings. */
export function NoteWidget() {
  const text = useTranslation().settings.widgets;
  return (
    <WidgetCard title={text.note}>
      <NoteField onDesktop />
    </WidgetCard>
  );
}
