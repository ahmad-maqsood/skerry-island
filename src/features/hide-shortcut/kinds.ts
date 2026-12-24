import * as api from "./api";
import { DEFAULT_HIDE_SHORTCUT, DEFAULT_VISIBILITY_SHORTCUT } from "./model";

/** The island's two global shortcuts: where each is stored and which native commands own it. */
export const SHORTCUT_KINDS = {
  minimize: {
    storageKey: "skerry-hide-shortcut",
    defaultShortcut: DEFAULT_HIDE_SHORTCUT,
    set: api.setIslandHideShortcut,
    getError: api.getIslandHideShortcutError,
    listenStatus: api.listenIslandHideShortcutStatus,
  },
  visibility: {
    storageKey: "skerry-visibility-shortcut",
    defaultShortcut: DEFAULT_VISIBILITY_SHORTCUT,
    set: api.setIslandVisibilityShortcut,
    getError: api.getIslandVisibilityShortcutError,
    listenStatus: api.listenIslandVisibilityShortcutStatus,
  },
} as const;

export type ShortcutKind = keyof typeof SHORTCUT_KINDS;
