import { useEffect, useState } from "react";
import { loadNote, NOTE_KEY, normalizeNote, saveNote } from "./storage";

/** The sticky note. The widget and its editors are in separate windows, so a change arrives through storage. */
export function useNote() {
  const [note, setNote] = useState(loadNote);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === NOTE_KEY) setNote(loadNote());
    };
    window.addEventListener("storage", onStorage);
    // A change made between the first read and the listener is not missed.
    setNote(loadNote());
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = (next: string) => {
    saveNote(next);
    setNote(normalizeNote(next));
  };

  return { note, update };
}
