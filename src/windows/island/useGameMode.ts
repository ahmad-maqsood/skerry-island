import { useEffect, useRef, useState } from "react";
import { rememberFullscreenApp } from "../../features/appearance/fullscreenApps";
import { getForegroundFullscreen, listenForegroundFullscreen, setIslandGameHide, setIslandGameQuiet } from "./api";
import { gameModeEffects, type FullscreenState, type GameModeEffects, type GameModeSettings } from "./gameMode";
import type { IslandMode } from "./types";

const NOT_FULLSCREEN: FullscreenState = { active: false, onIslandMonitor: false };

function logError(error: unknown) {
  console.error("Failed to watch for full-screen apps", error);
}

type GameModeActions = {
  mode: IslandMode;
  collapseIsland: () => void;
};

/**
 * Game mode: watches for a full-screen app in the foreground while game mode is on, and
 * returns what to hold back. When quiet starts, an open panel closes (hover closing is
 * held back too, so it would stay over the game).
 */
export function useGameMode(
  settings: GameModeSettings,
  { mode, collapseIsland }: GameModeActions,
): GameModeEffects {
  const watching = settings.gameDoNotDisturb || settings.gameHideIsland;
  const [fullscreen, setFullscreen] = useState<FullscreenState>(NOT_FULLSCREEN);
  const effects = gameModeEffects(watching ? fullscreen : NOT_FULLSCREEN, settings);
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    if (!watching) return;
    let didCancel = false;
    let unlisten: (() => void) | null = null;
    void listenForegroundFullscreen(setFullscreen)
      .then((nextUnlisten) => {
        if (didCancel) nextUnlisten();
        else unlisten = nextUnlisten;
      })
      .catch(logError);
    void getForegroundFullscreen()
      .then((value) => { if (!didCancel) setFullscreen(value); })
      .catch(logError);
    return () => {
      didCancel = true;
      unlisten?.();
    };
  }, [watching]);

  const seenApp = settings.gameHideIsland && fullscreen.active && fullscreen.onIslandMonitor ? fullscreen.app : null;
  useEffect(() => {
    if (seenApp) rememberFullscreenApp(seenApp);
  }, [seenApp]);

  useEffect(() => {
    if (effects.quiet && modeRef.current === "expanded") collapseIsland();
  }, [collapseIsland, effects.quiet]);

  // The native cursor loop reads this: a tucked island over a game is not hit at all.
  useEffect(() => {
    void setIslandGameQuiet(effects.quiet).catch(logError);
  }, [effects.quiet]);

  return effects;
}

/** Hides the island's window over a game, bringing it out while `notice` needs to be seen. */
export function useGameHide(hidden: boolean, notice: boolean) {
  useEffect(() => {
    void setIslandGameHide(hidden, hidden && notice).catch(logError);
  }, [hidden, notice]);
}
