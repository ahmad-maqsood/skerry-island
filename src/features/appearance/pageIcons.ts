import { Activity, Bell, Clipboard, CloudSun, FolderInput, Languages, ListChecks, Music2, Puzzle, SlidersVertical, type LucideIcon } from "lucide-react";
import type { PageDot } from "./types";

export const PAGE_ICONS: Record<PageDot, LucideIcon> = {
  todo: ListChecks,
  music: Music2,
  clipboard: Clipboard,
  shelf: FolderInput,
  translation: Languages,
  system: Activity,
  controls: SlidersVertical,
  weather: CloudSun,
  qq: Bell,
  plugins: Puzzle,
};
