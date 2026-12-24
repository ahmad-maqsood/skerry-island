export type GameModeSettings = {
  /** While a full-screen app is in front: no hover opening, no taking the focus, no message pop-ups. */
  gameDoNotDisturb: boolean;
  /** While a full-screen app fills the island's monitor: the island is not shown at all. */
  gameHideIsland: boolean;
  /** Full-screen apps the island is not hidden for. */
  gameHideExceptions: string[];
};

/** Same shape as ForegroundFullscreen in api.ts, kept here so tests can import this file alone. */
export type FullscreenState = { active: boolean; onIslandMonitor: boolean; app?: string | null };

export type GameModeEffects = {
  /** Hold back hover opening, hover focus and message previews. */
  quiet: boolean;
  /** Hide the island's window. */
  hidden: boolean;
};

/**
 * What game mode does now. Quiet applies to a full-screen app on any monitor: taking
 * its focus would minimize a game wherever it is. Hiding applies only on the island's own
 * monitor, and a hidden island is always quiet.
 */
export function gameModeEffects(fullscreen: FullscreenState, settings: GameModeSettings): GameModeEffects {
  const excepted = Boolean(fullscreen.app) && settings.gameHideExceptions.includes(fullscreen.app!);
  const hidden = fullscreen.active && fullscreen.onIslandMonitor && settings.gameHideIsland && !excepted;
  return {
    quiet: hidden || (fullscreen.active && settings.gameDoNotDisturb),
    hidden,
  };
}
