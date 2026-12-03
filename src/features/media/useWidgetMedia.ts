import { useCallback, useEffect, useState } from "react";
import { getMediaState, listenMediaSessionChanged, sendMediaCommand, type MediaCommand, type MediaState } from "./api";
import { DEFAULT_MEDIA_STATE, isSameMediaState } from "./mediaState";
import { pickMediaSource } from "./pickMediaSource";
import { loadMusicSourcePriority } from "./storage";

const POLL_MS = 1500;

/**
 * What is playing, for the desktop widget. It follows the player order from Settings → Music and
 * only reads: the island keeps that order, registers the shortcuts and times untimed players.
 */
export function useWidgetMedia() {
  const [state, setState] = useState<MediaState>(DEFAULT_MEDIA_STATE);
  const [target, setTarget] = useState<string | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      const read = await getMediaState(target);
      const saved = loadMusicSourcePriority();
      const next = pickMediaSource(read.sessions, saved.filter((source) => !source.archived)) ?? undefined;
      if (next !== target) {
        setTarget(next);
        return;
      }
      const archived = saved.some((source) => source.archived && source.id === read.activeSessionId);
      const shown = archived ? DEFAULT_MEDIA_STATE : read;
      setState((current) => (isSameMediaState(current, shown) ? current : shown));
    } catch (error) {
      console.warn("Could not read what is playing", error);
      setState(DEFAULT_MEDIA_STATE);
    }
  }, [target]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), POLL_MS);
    const unlisten = listenMediaSessionChanged(() => void refresh());
    unlisten.catch((error: unknown) => console.warn("Could not listen for media changes", error));
    return () => {
      window.clearInterval(timer);
      void unlisten.then((stop) => stop()).catch(() => {});
    };
  }, [refresh]);

  const run = useCallback((command: MediaCommand) => {
    void sendMediaCommand(command, target)
      .then(() => refresh())
      .catch((error: unknown) => console.warn(`Could not run ${command}`, error));
  }, [refresh, target]);

  return { state, run };
}
