import { useCallback, useEffect, useMemo, useState } from "react";
import type { MediaSessionInfo } from "./api";
import { rematchPin, type Pin } from "./pinMatch";
import type { KnownMediaSource } from "./storage";

/** A pinned player gone this long has been closed; shorter gaps happen as some change songs. */
export const PIN_FORGET_MS = 15_000;

const samePin = (a: Pin | null, b: Pin | null) => a?.key === b?.key && a?.title === b?.title;

/**
 * The player picked on the music page (MusicSourceSwitcher), and the players on offer there: the
 * open sessions of apps that are not archived. A player is a session, so two tabs of one browser
 * are two players. The pick is a session key; it is not saved, it follows its tab when an earlier
 * tab of the browser closes and the keys move (pinMatch.ts), and it ends when the session has been
 * closed for a while.
 */
export function usePinnedMediaSource(sessions: MediaSessionInfo[], archived: KnownMediaSource[]) {
  const [pick, setPick] = useState<Pin | null>(null);
  const sources = useMemo(() => {
    const hidden = new Set(archived.map((source) => source.id));
    return sessions.filter((session) => !hidden.has(session.id));
  }, [archived, sessions]);
  const isOpen = sources.some((source) => source.key === pick?.key);

  useEffect(() => {
    setPick((current) => {
      const next = rematchPin(current, sources);
      return samePin(current, next) ? current : next;
    });
  }, [sources]);

  useEffect(() => {
    if (!pick || isOpen) return;
    const timer = window.setTimeout(() => setPick(null), PIN_FORGET_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, pick]);

  /** Pins the session with this key; picking the pinned one again lets the island choose. */
  const togglePin = useCallback((key: string) => {
    const session = sources.find((source) => source.key === key);
    setPick((current) => (current?.key === key || !session ? null : { key, id: session.id, title: session.title }));
  }, [sources]);

  return { sources, pinnedId: isOpen ? pick?.key ?? null : null, togglePin };
}
