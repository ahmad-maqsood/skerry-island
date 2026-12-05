import { useTranslation } from "../../../i18n";
import { focusWidget, releaseWidgetFocus } from "../api";
import { NOTE_MAX_LENGTH } from "./storage";
import { useNote } from "./useNote";
import "./Note.css";

const warn = (error: unknown) => console.warn("Could not change the sticky note's keyboard focus", error);

/**
 * The box the sticky note is written in. `onDesktop` is the one inside the desktop widget itself:
 * a widget takes no keyboard focus, so that box asks for it while it is used and gives it back.
 */
export function NoteField({ onDesktop = false }: { onDesktop?: boolean }) {
  const text = useTranslation().settings.widgets;
  const { note, update } = useNote();
  return (
    <textarea
      className={onDesktop ? "widget-note-field widget-note-field--desktop" : "widget-note-field"}
      value={note}
      rows={onDesktop ? undefined : 2}
      maxLength={NOTE_MAX_LENGTH}
      placeholder={onDesktop ? text.noteEmpty : text.notePlaceholder}
      aria-label={text.notePlaceholder}
      onChange={(event) => update(event.target.value)}
      onFocus={onDesktop ? () => void focusWidget().catch(warn) : undefined}
      onBlur={onDesktop ? () => void releaseWidgetFocus().catch(warn) : undefined}
    />
  );
}
