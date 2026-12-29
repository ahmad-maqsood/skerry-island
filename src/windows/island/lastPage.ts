import { readString, writeString } from "../../lib/storage.ts";
import type { IslandPage } from "./types";

/** The tab the island had open when it was last used; expanding reopens it if that setting is on. */
export const LAST_PAGE_KEY = "skerry-last-page";

// Settings is not a tab, so it is not remembered.
const REMEMBERED_PAGES: readonly IslandPage[] = ["todo", "music", "clipboard", "shelf", "qq", "translation", "system", "controls", "weather", "plugins"];

export function normalizeLastPage(value: unknown): IslandPage {
  return REMEMBERED_PAGES.find((page) => page === value) ?? "todo";
}

export function loadLastPage(): IslandPage {
  return normalizeLastPage(readString(LAST_PAGE_KEY));
}

export function saveLastPage(page: IslandPage) {
  if (REMEMBERED_PAGES.includes(page)) writeString(LAST_PAGE_KEY, page);
}
