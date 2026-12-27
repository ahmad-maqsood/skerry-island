import { useCallback, useEffect, useMemo } from "react";
import { visibleCollapsedSlots } from "../../features/appearance/collapsedLayout";
// First: the message panels it loads bring CSS that must come before the page panels' and the shell's.
import { useIslandNotices } from "./useIslandNotices";
import { useIslandPopups } from "./useIslandPopups";
// The page panels; before IslandShell so their CSS keeps its place in the cascade.
import { IslandPages } from "./IslandPages";
import { useSettingsPresentation } from "../settings/useSettingsPresentation";
import { useSettingsNavigation } from "./useSettingsNavigation";
import { useIslandSettings } from "../../features/appearance/useIslandSettings";
import { slotsHiddenWithCat, usePixelCat, pixelCatShown } from "../../features/pixel-cat";
import { useDocumentTheme } from "../../features/appearance/useDocumentTheme";
import { resolveSchemeColors } from "../../features/appearance/theme";
import { useClipboardHistory } from "../../features/clipboard/useClipboardHistory";
// Imported after the page panels so its CSS keeps its place in the cascade.
import { IslandShell } from "./IslandShell";
import { useDoNotDisturb } from "../../features/quick-controls/doNotDisturbStore";
import { useMediaState } from "../../features/media/useMediaState";
import type { TodoItem } from "../../features/todos/types";
import { useIslandWindow } from "./useIslandWindow";
import { getExpandedIslandHeight } from "./expandedHeight";
import { getIslandStageStyle } from "./stageStyle";
import { shapedSettings } from "../../features/appearance/islandShape";
import { useCollapsedTodo } from "./useCollapsedTodo";
import { useMessageNotice } from "./useMessageNotice";
import { useGameHide, useGameMode } from "./useGameMode";
import { useIslandKeyboard } from "./useIslandKeyboard";
import { useCtrlWheelPages, wheelPageOrder } from "./useCtrlWheelPages";
import { useIslandFeatures } from "./useIslandFeatures";
import { useIslandNavigation } from "./useIslandNavigation";
import { useRestingPage } from "./useRestingPage";
import { useIslandTodos } from "./useIslandTodos";
import { usePetReactions } from "./usePetReactions";
import { useIslandTucking } from "./useIslandTucking";
import { useIslandShelf } from "./useIslandShelf";
import { useIslandHover } from "./useIslandHover";
import { useIdleUpdateInstall } from "../../features/updater/useIdleUpdateInstall";
import { useIslandTranslation } from "./useIslandTranslation";
import { warmQuickControls } from "../../features/quick-controls";
import { useSettingsPageHeight } from "./useSettingsPageHeight";
import { useControlsPageHeight } from "./useControlsPageHeight";
import { useScreenshotTuck } from "./useScreenshotTuck";
import { useIslandPickerOpen } from "../../lib/islandPicker";
import { TODO_DATE_PICKER_EXPANDED_ISLAND_HEIGHT } from "./layout";
// Must stay the last imports: they override the feature styles above.
import "../../styles/shared-window.css";
import "./IslandApp.css";

// Stands in for the todo list while todos are switched off, so the collapsed island shows none.
const NO_TODOS: TodoItem[] = [];

/**
 * The island window: puts the feature hooks together and hands their state to the shell and the
 * page panels. Each concern's wiring lives in its own use* hook next to this file; add new wiring
 * there rather than here, so parallel changes do not all meet in this file.
 */
export function IslandApp() {
  const navigation = useIslandNavigation();
  // The first brightness read opens the WMI connection: do it once the island has settled in, so the
  // System page's sliders are already there when it first opens.
  useEffect(() => {
    const timer = window.setTimeout(() => void warmQuickControls(), 1500);
    return () => window.clearTimeout(timer);
  }, []);
  const { mode, isTucked, messagePeek, page, setPage, collapseIsland, minimizeToEdge, holdTuck, openIslandPage, toggleClipboardHistory } = navigation;
  const [settings, setSettings] = useIslandSettings();
  const pixelCatSettings = usePixelCat().settings;
  const detachedSettings = useSettingsPresentation();
  const { openSettings, changePresentation } = useSettingsNavigation(openIslandPage, setPage);
  const { settingsContentHeight, reportSettingsHeight } = useSettingsPageHeight();
  const { controlsContentHeight, reportControlsHeight } = useControlsPageHeight();
  // Quiet while a full-screen app (usually a game) is in front, if game mode asks for it.
  const game = useGameMode(settings, { mode, collapseIsland });
  const { todos, activeTodoId, activeTodoIds, timer, timers, todoPageMode, todoListHeight, notesExpanded, notebookProps } = useIslandTodos({ settings, navigation, quiet: game.quiet });
  usePetReactions(todos, pixelCatSettings);
  // Windows' Do not disturb stops every pop-up. App notifications wait for one summary afterwards,
  // and they do so for a running round too if Settings → Todos asks for that.
  const doNotDisturb = useDoNotDisturb() === true;
  const focusing = doNotDisturb || (settings.todoEnabled && settings.quietWhileFocusing && timers.some((round) => !round.notified));
  const notices = useIslandNotices(settings, { mode, isTucked, quiet: game.quiet, focusing, doNotDisturb });
  useIdleUpdateInstall(mode === "collapsed", game.quiet);
  const { systemNotifications, preview, hasMessagePreview, dismissPreview, canPreviewMessages } = notices;
  useGameHide(game.hidden, settings.gameShowNotices && hasMessagePreview);
  // The output level shows only on the collapsed island (its waveform).
  const media = useMediaState(settings.musicEnabled, mode === "collapsed");

  const songPlaying = settings.musicEnabled && media.mediaState.playbackStatus === "playing" && Boolean(media.mediaState.title);
  // Never while a song plays: the song gets the bar.
  const pixelCatOn = pixelCatShown(pixelCatSettings, songPlaying);
  const cover = settings.collapsedShowCover && songPlaying ? media.mediaState.thumbnail : null;
  const { collapsedTaskTitle, collapsedTodoCount, collapsedItem, collapsedIslandWidth, todoRotation, collapsedTimer, idlePill } =
    useCollapsedTodo(
      settings.todoEnabled ? todos : NO_TODOS,
      settings.todoEnabled ? activeTodoId : null,
      settings.todoEnabled ? settings : { ...settings, showIdleTodoCount: false },
      mode !== "collapsed" || isTucked || !settings.showCollapsedText || hasMessagePreview,
      { lyricsPlaying: songPlaying, hasPreview: hasMessagePreview, coverWanted: Boolean(cover), timer: settings.todoEnabled ? timer : null,
        activeIds: settings.todoEnabled ? activeTodoIds : [], timers: settings.todoEnabled ? timers : [] },
    );
  // The cover goes with the lyric line: when something ranked above lyrics is shown, it goes too.
  const collapsedCover = collapsedItem === "lyrics" ? cover : null;
  const notice = useMessageNotice(preview, settings, { mode, isTucked, quiet: game.quiet, collapsedIslandWidth });
  useIslandTucking({
    settings,
    navigation,
    hasMessagePreview,
    activity: { collapsedItem, songPlaying, activeTodoId, timer },
    gameHolds: game.quiet,
  });

  const openMessages = useCallback(() => openIslandPage("qq"), [openIslandPage]);

  const clipboard = useClipboardHistory(toggleClipboardHistory);
  const { clipboardHistory } = clipboard;
  // A copied text and a new song pop out like a notification.
  useIslandPopups({
    settings,
    showPreview: systemNotifications.showPreview,
    canPreview: canPreviewMessages,
    clipboardHistory,
    ownCopyAtRef: clipboard.ownCopyAtRef,
    mediaState: media.mediaState,
    pinnedSourceId: media.pinnedSourceId,
  });

  const { features, navigateToPage: openEnabledPage } = useIslandFeatures({
    settings,
    clipboardEnabled: clipboardHistory.settings.enabled,
    systemNotificationsEnabled: systemNotifications.snapshot.enabled,
    page,
    setPage,
    openIslandPage,
  });
  // The island pages in the header's order; expanding opens the first, or the last one shown if that is switched on.
  const tabOrder = useMemo(
    () => wheelPageOrder(settings.pageOrder, features, settings.clipboardDetached),
    [features, settings.clipboardDetached, settings.pageOrder],
  );
  const restingPage = useRestingPage(mode, page, tabOrder, settings.rememberLastPage, setPage);
  const expandIsland = useCallback(() => openEnabledPage(restingPage ?? page), [openEnabledPage, page, restingPage]);
  const { fileShelf, isShelfDropping } = useIslandShelf(settings, navigation);
  const pickerOpen = useIslandPickerOpen();
  const expandedIslandHeight = Math.max(pickerOpen && page === "todo" ? TODO_DATE_PICKER_EXPANDED_ISLAND_HEIGHT : 0, getExpandedIslandHeight({
    page,
    todoPageMode,
    todos,
    todoListHeight,
    hasMediaCommandError: Boolean(media.mediaCommandError),
    hasMusicSwitcher: media.sources.length > 1,
    maxPanelHeight: settings.maxPanelHeight,
    clipboardVisibleRows: settings.clipboardVisibleRows,
    todoVisibleRows: settings.todoVisibleRows,
    settingsContentHeight,
    controlsContentHeight,
    shelfItems: fileShelf.items.length,
    notesExpanded,
  }));
  const scheme = useDocumentTheme(settings);
  const colors = useMemo(() => resolveSchemeColors(settings, scheme), [settings, scheme]);
  const stageStyle = useMemo(
    () => getIslandStageStyle(shapedSettings(settings), colors, notice.size?.width ?? collapsedIslandWidth, expandedIslandHeight, notice.size?.height),
    [collapsedIslandWidth, colors, expandedIslandHeight, settings, notice.size],
  );


  const {
    isPositionDetached,
    nativeGlassState,
    startIslandDrag,
    resetIslandPosition,
  } = useIslandWindow({
    mode,
    isTucked,
    settings,
    setSettings,
    expandedIslandHeight,
    collapsedIslandWidth,
    notice: notice.nativeNotice,
    onCollapse: collapseIsland,
  });

  // Minimizing also sends away a pop-up showing (a copy, a song): it would slide the island back out.
  // The island then stays at the edge until clicked; with that switched off (and idle tucking on) a hover peeks it out.
  const minimizeAndDismiss = useCallback(() => {
    dismissPreview();
    if (settings.autoTuck && !settings.minimizeUntilClick) minimizeToEdge();
    else holdTuck();
  }, [dismissPreview, holdTuck, minimizeToEdge, settings.autoTuck, settings.minimizeUntilClick]);

  // The shortcut brings a tucked island out, however it was tucked. Otherwise it holds the island
  // at the edge (until clicked or pressed again), whatever the minimize button does.
  const { releaseHold } = navigation;
  const toggleMinimize = useCallback(() => {
    if (isTucked) {
      releaseHold();
      return;
    }
    dismissPreview();
    holdTuck();
  }, [dismissPreview, holdTuck, isTucked, releaseHold]);

  const tuckForScreenshot = useScreenshotTuck(holdTuck, dismissPreview, navigation.softenHold);

  const hoverTucked = useIslandHover({
    settings,
    navigation,
    quiet: game.quiet,
    hasMessagePreview,
    expandIsland,
  });

  useIslandKeyboard(
    clipboardHistory.settings.enabled && clipboardHistory.settings.shortcutEnabled,
    clipboardHistory.settings.shortcut,
    toggleClipboardHistory,
    collapseIsland,
    toggleMinimize,
  );

  useCtrlWheelPages({
    enabled: settings.ctrlWheelPages,
    mode,
    page,
    pages: tabOrder,
    onPageChange: setPage,
  });

  const { openTranslator } = useIslandTranslation(
    settings.translationEnabled,
    mode,
    page,
    openIslandPage,
    collapseIsland,
  );

  return (
    <main className={`stage stage--font-${settings.fontFamily}`} data-tone={colors.tone} style={stageStyle}>
      <IslandShell
        systemNotifications={systemNotifications}
        onOpenMessages={openMessages}
        preview={preview}
        notice={notice.size}
        mode={mode}
        page={page}
        expandedHeight={expandedIslandHeight}
        material={settings.material}
        nativeGlassState={nativeGlassState}
        isTucked={isTucked}
        focusing={focusing}
        peekedForMessage={messagePeek}
        tuckStyle={settings.tuckStyle}
        topEdgeShoulders={settings.topEdgeShoulders}
        positionLocked={settings.positionLocked}
        isDetached={isPositionDetached || settings.marginY > 0}
        islandShape={settings.islandShape}
        showCollapsedText={settings.showCollapsedText}
        collapsedTaskTitle={collapsedTaskTitle}
        todoRotation={todoRotation}
        todoTimer={settings.todoEnabled ? collapsedTimer : null}
        collapsedTodoCount={collapsedTodoCount}
        collapsedItem={collapsedItem}
        idlePill={idlePill}
        wavesStill={settings.musicWavesStillWithSystem}
        collapsedLayout={visibleCollapsedSlots(settings.collapsedLayout, slotsHiddenWithCat(settings.collapsedHidden, pixelCatOn))}
        collapsedCover={collapsedCover}
        lyricsSettings={settings}
        pageOrder={settings.pageOrder}
        pageButtonStyle={settings.pageButtonStyle}
        onPageOrderChange={(pageOrder) => setSettings({ ...settings, pageOrder })}
        mediaState={media.mediaState}
        features={features}
        shelfCount={settings.shelfEnabled && settings.shelfShowCount ? fileShelf.items.length : null}
        onOpenPage={openEnabledPage}
        onExpand={expandIsland}
        onWindowDragStart={startIslandDrag}
        onCollapse={collapseIsland}
        onResetPosition={resetIslandPosition}
        onMinimize={settings.showMinimizeButton ? minimizeAndDismiss : null}
        onOpenTranslator={settings.translationEnabled ? openTranslator : null}
        onOpenSettings={openSettings}
        onReveal={hoverTucked}
        // Only at the edge: out for a pop-up, a click does what it normally does (minimize included).
        onReleaseHold={navigation.isHeld && isTucked ? navigation.releaseHold : null}
        onPageChange={setPage}
      >
        <IslandPages
          page={page}
          mode={mode}
          settings={settings}
          onSettingsChange={setSettings}
          detachedSettings={detachedSettings}
          onDetachedSettingsChange={(value) => void changePresentation(value)}
          onSettingsHeight={reportSettingsHeight}
          onControlsHeight={reportControlsHeight}
          onScreenshot={tuckForScreenshot}
          features={features}
          systemNotifications={systemNotifications}
          media={media}
          clipboard={clipboard}
          fileShelf={fileShelf}
          isShelfDropping={isShelfDropping}
          notebookProps={notebookProps}
        />
      </IslandShell>
    </main>
  );
}
