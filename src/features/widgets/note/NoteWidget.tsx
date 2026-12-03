import { useTranslation } from "../../../i18n";
import { WidgetCard } from "../WidgetCard";
import { useNote } from "./useNote";
import "./Note.css";

/** The pinned note on the desktop. It is written in the island (Todos → Notes) or in Settings. */
export function NoteWidget() {
  const text = useTranslation().settings.widgets;
  const { note } = useNote();
  return (
    <WidgetCard title={text.note}>
      <p className={note.trim() ? "widget-note__text" : "widget-note__text widget-note__text--empty"}>
        {note.trim() ? note : text.noteEmpty}
      </p>
    </WidgetCard>
  );
}
