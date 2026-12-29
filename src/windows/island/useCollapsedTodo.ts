import { isUpdateTodo } from "../../features/todos/updateTodo";
import { useMemo } from "react";
import { useClockWeather, useCurrentWeather } from "../../features/weather";
import { useCollapsedStatusWidth } from "./useCollapsedStatusWidth";
import { clockWeatherWidth } from "../../features/weather";
import { pixelCatWidth, usePixelCatShown } from "../../features/pixel-cat";
import { COLLAPSED_PADDING } from "../../features/appearance/settingsLimits";
import type { IslandSettings } from "../../features/appearance/types";
import type { TodoItem } from "../../features/todos/types";
import { formatTodoCountdown, type TodoTimer } from "../../features/todos/timer";
import { useTranslation } from "../../i18n";
import { getCollapsedTextUnits } from "../../utils/text";
import { useTodoRotation } from "./useIslandAutomation";
import { alignCollapsedIslandWidth, getCollapsedIslandWidth, hugTitleWidth, IDLE_COLLAPSED_ISLAND_WIDTH, MAX_COLLAPSED_ISLAND_WIDTH } from "./layout";
import { pickCollapsedItem } from "./collapsedItem";
import { isIdlePill, MIN_COMPACT_PILL_WIDTH, MIN_PETLESS_WIDTH, MIN_PILL_PREVIEW_WIDTH, withPetlessMinimum } from "./pillIdle";
import { selectRotatingTodos } from "../../features/todos/todoRotation";
import type { TodoRotationDisplay } from "./CollapsedTodoContent";

// Lyric lines come and go every few seconds; the island keeps its widest size for them rather
// than resizing with each line.
const LYRICS_WIDTH_TEXT = "♪".repeat(24);
// The song's cover (22px) and the gap after it.
const COVER_WIDTH = 30;
// A countdown pill beside the todo title: gap, padding and about 7px a digit (12px a CJK glyph).
function timerPillWidth(text: string, fontScale: number) {
  return 20 + fontScale * [...text].reduce((width, char) => width + (/[\u2E80-\uFFFF]/.test(char) ? 12 : 7), 0);
}

/**
 * What the collapsed island shows: the lyric
 * line while a song plays (`lyricsPlaying`), or for todos the active (or rotating) todo title,
 * otherwise the pending count; whichever comes first in Settings → Collapsed island
 * of those that have something to show (`collapsedItem`); a todo only claims its rank once one is
 * started (pickCollapsedItem). Also the width that needs, with room
 * for the song's cover beside the lyric line when `coverWanted`.
 */
export function useCollapsedTodo(
  todos: TodoItem[],
  activeTodoId: string | null,
  settings: IslandSettings,
  isRotationPaused: boolean,
  { lyricsPlaying = false, coverWanted = false, timer = null, activeIds, timers, hasPreview = false }: { lyricsPlaying?: boolean; coverWanted?: boolean; timer?: TodoTimer | null; activeIds?: string[]; timers?: TodoTimer[]; hasPreview?: boolean } = {},
) {
  const t = useTranslation();
  const clockWeather = useClockWeather();
  // Dragged off the island in Settings → Collapsed island, they take no room and fetch nothing.
  // The pixel cat walks where the clock would be: no time, and a wider island for it to walk in.
  const catOn = usePixelCatShown(lyricsPlaying);
  const clockOn = !catOn && clockWeather.settings.showClock && !settings.collapsedHidden.includes("clock");
  const weather = useCurrentWeather(clockWeather.settings.showWeather && !settings.collapsedHidden.includes("weather"),
    clockWeather.settings.location);
  const pendingTodoIds = useMemo(
    () => todos.filter((todo) => !todo.completed && !isUpdateTodo(todo)).map((todo) => todo.id),
    [todos],
  );
  const rotationTodos = useMemo(() => selectRotatingTodos(todos, activeIds ?? (activeTodoId ? [activeTodoId] : [])), [todos, activeIds, activeTodoId]);
  const rotationIds = useMemo(() => rotationTodos.map((todo) => todo.id), [rotationTodos]);
  const rotating = settings.rotateTodos && rotationTodos.length > 0;
  const rotatingTodoId = useTodoRotation(
    rotationIds,
    activeTodoId,
    rotating,
    settings.todoRotationSeconds,
    isRotationPaused || settings.todoRotationMode === "scroll",
  );
  const displayedTodoId = rotating && settings.todoRotationMode === "scroll" ? rotationIds[0] : rotatingTodoId;
  const collapsedTimer = timers?.find((round) => round.todoId === displayedTodoId)
    ?? (timer?.todoId === displayedTodoId ? timer : null);
  const todoRotation: TodoRotationDisplay | null = rotating ? {
    ids: rotationIds,
    titles: rotationTodos.map((todo) => todo.title), mode: settings.todoRotationMode,
    timers: rotationTodos.map((todo) => timers?.find((round) => round.todoId === todo.id)
      ?? (timer?.todoId === todo.id ? timer : null)),
    selectedIndex: Math.max(0, rotationIds.indexOf(displayedTodoId ?? "")),
    speed: settings.todoScrollSpeed, paused: isRotationPaused,
  } : null;
  const collapsedTaskTitle = useMemo(() => {
    const activeTodo = todos.find(
      (todo) => todo.id === displayedTodoId && !todo.completed,
    );
    return activeTodo?.title ?? null;
  }, [displayedTodoId, todos]);
  // "0 todos left" is not worth a hint; with nothing pending the bar shows what it
  // would without a todo count.
  const pendingTodoCount = pendingTodoIds.length;
  const collapsedTodoCount = settings.showIdleTodoCount && !collapsedTaskTitle && pendingTodoCount > 0
    ? pendingTodoCount
    : null;
  const collapsedItem = timers?.length || timer ? "todo" : pickCollapsedItem(settings.collapsedPriority, {
    lyrics: lyricsPlaying,
    todo: collapsedTaskTitle !== null || collapsedTodoCount !== null,
  }, activeTodoId !== null && pendingTodoIds.includes(activeTodoId));
  const idlePill = isIdlePill({
    pill: settings.islandShape === "pill", autoWidth: settings.collapsedAutoWidth, songPlaying: lyricsPlaying,
    hasPreview, hasTimer: Boolean(timers?.length || timer), collapsedItem, taskTitle: collapsedTaskTitle,
    todoCountShown: settings.showCollapsedText && collapsedTodoCount !== null,
  });
  // The title the bar sizes itself to: the widest of those rotating through, so it never resizes.
  const sizingTitle = collapsedItem !== "todo" || !settings.showCollapsedText || !settings.collapsedAutoWidth ? null
    : rotating && rotationTodos.length
      ? rotationTodos.reduce((widest, todo) => getCollapsedTextUnits(todo.title) > getCollapsedTextUnits(widest) ? todo.title : widest, "")
      : collapsedTaskTitle;
  const statusWidth = useCollapsedStatusWidth(idlePill || clockOn || catOn || weather !== null || sizingTitle !== null,
    settings.islandFontPercent / 100, idlePill);
  const statusMinimum = idlePill ? 0 : statusWidth;
  const baseIslandWidth = useMemo(() => {
    if (!settings.collapsedAutoWidth) return settings.collapsedWidth;
    const fontScale = settings.islandFontPercent / 100;
    // A fixed width for the whole round; ticking digits never resize the native window.
    const widestTimer = (timers ?? (timer ? [timer] : [])).reduce<string | null>((widest, round) => {
      const text = round.notified ? t.todo.timeUp : formatTodoCountdown(round.durationMinutes * 60);
      return !widest || text.length > widest.length ? text : widest;
    }, null);
    const todoText = rotating && rotationTodos.length
      ? rotationTodos.reduce((widest, todo) => getCollapsedIslandWidth(todo.title, 0, fontScale) > getCollapsedIslandWidth(widest, 0, fontScale) ? todo.title : widest, "")
      : collapsedTaskTitle ?? (collapsedTodoCount !== null ? t.island.pendingTodos(collapsedTodoCount) : null);
    const itemText = collapsedItem === "lyrics" ? LYRICS_WIDTH_TEXT : collapsedItem === "todo" ? todoText : null;
    const text = settings.showCollapsedText ? itemText ?? "" : "";
    // The automatic widths were set with 18px each side: more side space adds to the width, less
    // keeps it and gives the text the room.
    const sides = 2 * (settings.collapsedPadding - COLLAPSED_PADDING.default);
    const extra = sides + (coverWanted && collapsedItem === "lyrics" ? COVER_WIDTH
      : widestTimer && collapsedItem === "todo" && settings.showCollapsedText ? timerPillWidth(widestTimer, fontScale) : 0);
    // Nothing to show in the text slot: no room reserved for text, just the status icons.
    if (text.trim() === "") {
      return alignCollapsedIslandWidth(
        Math.min(MAX_COLLAPSED_ISLAND_WIDTH, IDLE_COLLAPSED_ISLAND_WIDTH + Math.max(0, extra)),
        window.innerWidth,
        window.devicePixelRatio,
        IDLE_COLLAPSED_ISLAND_WIDTH,
      );
    }
    return alignCollapsedIslandWidth(
      getCollapsedIslandWidth(text, extra, fontScale),
      window.innerWidth,
      window.devicePixelRatio,
    );
  }, [collapsedItem, collapsedTaskTitle, collapsedTodoCount, coverWanted, settings.collapsedAutoWidth,
    settings.collapsedPadding, settings.collapsedWidth, settings.islandFontPercent, settings.showCollapsedText, t, timer, timers, rotating, rotationTodos]);

  const clockWeatherSized = clockWeatherWidth(
    baseIslandWidth,
    clockOn,
    weather !== null,
    settings.islandFontPercent / 100,
    statusMinimum,
    clockWeather.settings.showSeconds,
  );
  const fullWidth = catOn ? pixelCatWidth(clockWeatherSized, statusMinimum) : clockWeatherSized;
  const countdown = sizingTitle === null ? 0 : (timers ?? (timer ? [timer] : [])).reduce((widest, round) => Math.max(widest,
    timerPillWidth(round.notified ? t.todo.timeUp : formatTodoCountdown(round.durationMinutes * 60), settings.islandFontPercent / 100)), 0);
  const titleWidth = sizingTitle === null ? fullWidth : alignCollapsedIslandWidth(
    hugTitleWidth(fullWidth, statusWidth, 64 * settings.islandFontPercent / 100, sizingTitle, countdown, settings.islandFontPercent / 100),
    window.innerWidth, window.devicePixelRatio, IDLE_COLLAPSED_ISLAND_WIDTH);
  // A pill grows for a message even when it has no text of its own to size it.
  const shownWidth = settings.islandShape === "pill" && settings.collapsedAutoWidth && hasPreview
    ? Math.max(titleWidth, MIN_PILL_PREVIEW_WIDTH) : titleWidth;
  // Until the idle bar has been measured it takes the narrowest width.
  const minimumWidth = catOn || !settings.collapsedAutoWidth ? MIN_COMPACT_PILL_WIDTH : MIN_PETLESS_WIDTH;
  const collapsedIslandWidth = idlePill
    ? alignCollapsedIslandWidth(Math.max(minimumWidth, statusWidth), window.innerWidth, window.devicePixelRatio, minimumWidth)
    : withPetlessMinimum(shownWidth, catOn, settings.collapsedAutoWidth);
  return { collapsedTaskTitle, collapsedTodoCount, collapsedItem, collapsedIslandWidth, todoRotation, collapsedTimer, idlePill };
}
