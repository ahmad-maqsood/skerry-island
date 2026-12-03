import { useWidgets } from "../useWidgets";
import { NoteField } from "./NoteField";

/** The note box in the island, there only while the sticky note widget is switched on. */
export function PinnedNoteField() {
  const { state } = useWidgets();
  return state?.note ? <NoteField /> : null;
}
