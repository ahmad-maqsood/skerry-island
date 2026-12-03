import { useTranslation } from "../../../i18n";
import { NOTE_MAX_LENGTH } from "./storage";
import { useNote } from "./useNote";
import "./Note.css";

/** The box the sticky note is written in. */
export function NoteField() {
  const text = useTranslation().settings.widgets;
  const { note, update } = useNote();
  return (
    <textarea
      className="widget-note-field"
      value={note}
      rows={2}
      maxLength={NOTE_MAX_LENGTH}
      placeholder={text.notePlaceholder}
      aria-label={text.notePlaceholder}
      onChange={(event) => update(event.target.value)}
    />
  );
}
