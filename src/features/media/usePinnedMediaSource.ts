import { useCallback, useEffect, useMemo, useState } from "react";
import type { MediaSessionInfo } from "./api";
import type { KnownMediaSource } from "./storage";

/** A pinned player gone this long has been closed; shorter gaps happen as some change songs. */
export const PIN_FORGET_MS = 15_000;

/**
 * The player picked on the music page (MusicSourceSwitcher), and the players on offer there: the
 * open sessions of apps that are not archived. A player is a session, so two tabs of one browser
 * are two players. The pick is a session key; it is not saved, and it ends when the session has
 * been closed for a while.
 */
export function usePinnedMediaSource(sessions: MediaSessionInfo[], archived: KnownMediaSource[]) {
  const [pick, setPick] = useState<string | null>(null);
  const sources = useMemo(() => {
    const hidden = new Set(archived.map((source) => source.id));
    return sessions.filter((session) => !hidden.has(session.id));
  }, [archived, sessions]);
  const isOpen = sources.some((source) => source.key === pick);

  useEffect(() => {
    if (!pick || isOpen) return;
    const timer = window.setTimeout(() => setPick(null), PIN_FORGET_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, pick]);

  /** Pins the session with this key; picking the pinned one again lets the island choose. */
  const togglePin = useCallback((key: string) => setPick((current) => (current === key ? null : key)), []);

  return { sources, pinnedId: isOpen ? pick : null, togglePin };
}
