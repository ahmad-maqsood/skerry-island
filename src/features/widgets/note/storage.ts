import { readString, writeString } from "../../../lib/storage.ts";

export const NOTE_KEY = "skerry-widget-note";
/** About what the widget can show; longer text would only be cut off there. */
export const NOTE_MAX_LENGTH = 400;

export const normalizeNote = (value: string | null) => (value ?? "").slice(0, NOTE_MAX_LENGTH);
export const loadNote = () => normalizeNote(readString(NOTE_KEY));
export const saveNote = (note: string) => writeString(NOTE_KEY, normalizeNote(note));
