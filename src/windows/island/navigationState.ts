import type { PreviewSnapshot } from "./panelPreviewPlan.ts";
import type { IslandMode, IslandPage } from "./types.ts";

/**
 * Where the island is: open or collapsed, which page, and how it is tucked. Every change goes
 * through `navigationReducer` below, the one table of what each action does to each flag, so a
 * rule such as "a held island ignores everything automatic" lives in one place and can be tested
 * without React (useIslandNavigation.ts applies it).
 *
 * How a tuck looks in these flags:
 *  - minimized: tucked, peek on (hovering only peeks it out, and it slides back);
 *  - held: tucked, held on (only a click on it, or the shortcut, brings it out);
 *  - idle: tucked, automatic on, and peek on when it slides back after a peek;
 *  - dragged to the edge or tucked by hand: tucked alone.
 */
export type NavigationState = {
  mode: IslandMode;
  page: IslandPage;
  tucked: boolean;
  /** Tucked and held there: hovering and everything automatic leave it alone; a pop-up still slides it out. */
  held: boolean;
  /** Tucked such that hovering only peeks it out, and it slides back once the cursor leaves. */
  peek: boolean;
  /** How long a peeking island waits after the cursor leaves; null keeps the minimize default. */
  peekRetractDelayMs: number | null;
  /** Slid out by a pop-up (not the cursor) and due to slide straight back (tuckRules.ts). */
  messagePeek: boolean;
  /** The current tuck came from the idle timer: "stay visible while…" may undo it (tuckRules.ts). */
  automatic: boolean;
};

export type NavigationAction =
  | { type: "setMode"; mode: IslandMode }
  | { type: "setPage"; page: IslandPage }
  /** Closes the panel; keeps a peek, so the island slides back once the cursor leaves. Not while held. */
  | { type: "collapse" }
  | { type: "tuck" }
  /** The minimize button with idle tucking on: tucks, and hovering only peeks it out. */
  | { type: "minimize" }
  /** The minimize button or shortcut with idle tucking off: tucks until it is clicked. */
  | { type: "hold" }
  /** The idle timer: given a delay, a hover only peeks it out and it slides back after that; null leaves it out. */
  | { type: "idleTuck"; retractDelayMs: number | null }
  | { type: "reveal" }
  /** Slides out for a pop-up and goes back once it has gone, even a held island. */
  | { type: "revealForMessage" }
  /** A click on a held island: it comes out and stays until it is tucked again. */
  | { type: "releaseHold" }
  /** A held island stays tucked but stops being held: hovering peeks it out again, as after minimizing. */
  | { type: "softenHold" }
  | { type: "settleMessagePeek" }
  /** Slides out under the cursor. Not while held. */
  | { type: "peek" }
  | { type: "endPeek" }
  | { type: "resumePeek" }
  | { type: "openPage"; page: IslandPage }
  /** For pages that open by themselves (a todo timer running out): a held island stays tucked. */
  | { type: "openPageForAlert"; page: IslandPage }
  /** A settings preview puts the island in a given state, or gives the saved one back. */
  | { type: "restore"; snapshot: PreviewSnapshot };

export function initialNavigationState(page: IslandPage): NavigationState {
  return { mode: "collapsed", page, tucked: false, held: false, peek: false, peekRetractDelayMs: null, messagePeek: false, automatic: false };
}

/** Out in `mode`, with nothing left of an earlier tuck (but the peek delay, which the next tuck sets). */
function settled(state: NavigationState, mode: IslandMode): NavigationState {
  return { ...state, mode, held: false, tucked: false, peek: false, automatic: false, messagePeek: false };
}

function out(state: NavigationState): NavigationState {
  return { ...state, tucked: false, peek: false, automatic: false, messagePeek: false };
}

export function navigationReducer(state: NavigationState, action: NavigationAction): NavigationState {
  switch (action.type) {
    case "setMode":
      return settled(state, action.mode);
    case "setPage":
      return state.page === action.page ? state : { ...state, page: action.page };
    case "collapse":
      return state.held ? state : { ...state, mode: "collapsed", tucked: false };
    case "tuck":
      return { ...settled(state, "collapsed"), tucked: true };
    case "minimize":
      return { ...settled(state, "collapsed"), tucked: true, peek: true, peekRetractDelayMs: null };
    case "hold":
      return { ...settled(state, "collapsed"), tucked: true, held: true };
    case "idleTuck":
      // A held island out for a pop-up goes back by itself; tucking it here would drop the hold.
      return state.held ? state : {
        ...settled(state, "collapsed"), tucked: true, peek: action.retractDelayMs !== null,
        peekRetractDelayMs: action.retractDelayMs, automatic: true,
      };
    case "reveal":
      return state.held ? state : out(state);
    case "revealForMessage":
      return { ...state, tucked: false, peek: true, messagePeek: true };
    case "releaseHold":
      return out({ ...state, held: false });
    case "softenHold":
      // Only a held, tucked island changes; the same shape as "minimize", so a hover peeks it out.
      return state.held && state.tucked ? { ...state, held: false, peek: true, peekRetractDelayMs: null } : state;
    case "settleMessagePeek":
      return state.messagePeek ? { ...state, messagePeek: false } : state;
    case "peek":
      return state.held ? state : { ...state, tucked: false, messagePeek: false };
    case "endPeek":
      return { ...state, mode: "collapsed", tucked: true };
    case "resumePeek":
      return state.peek ? state : { ...state, peek: true };
    case "openPage":
      return { ...settled(state, "expanded"), page: action.page };
    case "openPageForAlert":
      return state.held ? state : { ...settled(state, "expanded"), page: action.page };
    case "restore": {
      const { snapshot } = action;
      return {
        ...state, mode: snapshot.mode, page: snapshot.page, tucked: snapshot.isTucked, peek: snapshot.retractsAfterPeek,
        peekRetractDelayMs: snapshot.peekRetractDelayMs, held: snapshot.isHeld ?? false, messagePeek: false,
      };
    }
  }
}
