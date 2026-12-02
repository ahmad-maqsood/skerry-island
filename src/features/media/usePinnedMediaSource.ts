import { useCallback, useEffect, useMemo, useState } from "react";
import type { MediaSessionInfo } from "./api";
import type { KnownMediaSource } from "./storage";

/** A pinned player gone this long has been closed; shorter gaps happen as some change songs. */
export const PIN_FORGET_MS = 15_000;

/**
 * The player picked on the music page (MusicSourceSwitcher), and the players on offer there: the
 * open ones that are not archived. The pick is not saved; it ends when the player has been closed
 * for a while.
 */
export function usePinnedMediaSource(sessions: MediaSessionInfo[], archived: KnownMediaSource[]) {
  const [pick, setPick] = useState<string | null>(null);
  const sources = useMemo(() => {
    const hidden = new Set(archived.map((source) => source.id));
    return sessions.filter((session) => !hidden.has(session.id));
  }, [archived, sessions]);
  const isOpen = sources.some((source) => source.id === pick);

  useEffect(() => {
    if (!pick || isOpen) return;
    const timer = window.setTimeout(() => setPick(null), PIN_FORGET_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, pick]);

  /** Pins `id`; picking the pinned player again lets the island choose. */
  const togglePin = useCallback((id: string) => setPick((current) => (current === id ? null : id)), []);

  return { sources, pinnedId: isOpen ? pick : null, togglePin };
}
