import type { ReactNode } from "react";
import { MessagesPanel } from "../../features/messages/Messages";
import type { SystemNotificationsController } from "../../features/messages/system-notifications/useSystemNotifications";
import { TodoNotebook } from "../../features/todos/TodoNotebook";
import type { useTodos } from "../../features/todos/useTodos";
import { openSettingsWindow } from "../settings/api";
import { LazySettingsPanel } from "./LazySettingsPanel";
import "../settings/IslandSettingsPage.css";
import { usePluginFeed, usePluginFilter } from "../../features/plugins";
import { PluginsPanel } from "./PluginsPanel";
import type { IslandSettings } from "../../features/appearance/types";
import type { useClipboardHistory } from "../../features/clipboard/useClipboardHistory";
import { MusicPlayerPanel } from "../../features/media/MusicPlayerPanel";
import type { useMediaState } from "../../features/media/useMediaState";
import type { useFileShelf } from "../../features/file-shelf/useFileShelf";
import { ControlsPanel } from "../../features/quick-controls";
import { getTodoScrollStartRows } from "./layout";
import { lazyPanel } from "./lazyPanel";
import type { useIslandFeatures } from "./useIslandFeatures";
import type { useIslandNavigation } from "./useIslandNavigation";

// Pages most sessions open rarely are fetched on first use (lazyPanel). Todos, Music, Messages and
// Controls stay in the main bundle: they are the pages people open straight away, and Controls
// reports the height the island resizes to.
const TranslationPanel = lazyPanel(async () => (await import("../../features/translation/TranslationPanel")).TranslationPanel);
const ClipboardHistoryPanel = lazyPanel(async () => (await import("../../features/clipboard/ClipboardHistoryPanel")).ClipboardHistoryPanel);
const FileShelfPanel = lazyPanel(async () => (await import("../../features/file-shelf/FileShelfPanel")).FileShelfPanel);
const WeatherPanel = lazyPanel(async () => (await import("../../features/weather/WeatherPanel")).WeatherPanel);
const SystemPanel = lazyPanel(async () => (await import("../../features/system-monitor/SystemPanel")).SystemPanel);

type IslandPagesProps = {
  page: ReturnType<typeof useIslandNavigation>["page"];
  mode: ReturnType<typeof useIslandNavigation>["mode"];
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings | ((current: IslandSettings) => IslandSettings)) => void;
  /** Whether settings open in their own window (then this page is not used). */
  detachedSettings: boolean;
  onDetachedSettingsChange: (detached: boolean) => void;
  /** The height the open settings page needs (useSettingsPageHeight). */
  onSettingsHeight: (height: number) => void;
  /** The height the Controls page needs (useControlsPageHeight). */
  onControlsHeight: (height: number) => void;
  onScreenshot: (capture: () => void) => void;
  features: ReturnType<typeof useIslandFeatures>["features"];
  systemNotifications: SystemNotificationsController;
  media: ReturnType<typeof useMediaState>;
  clipboard: ReturnType<typeof useClipboardHistory>;
  fileShelf: ReturnType<typeof useFileShelf>;
  isShelfDropping: boolean;
  notebookProps: ReturnType<typeof useTodos>["notebookProps"];
};

/** The expanded island's page panels; the one for `page` shows. */
export function IslandPages({
  page,
  mode,
  settings,
  onSettingsChange,
  detachedSettings,
  onDetachedSettingsChange,
  onSettingsHeight,
  onControlsHeight,
  onScreenshot,
  systemNotifications,
  media,
  clipboard,
  fileShelf,
  isShelfDropping,
  notebookProps,
}: IslandPagesProps): ReactNode {
  const pluginFilter = usePluginFilter(usePluginFeed());
  const { mediaState, isMediaTrackChanging, mediaCommandError, runMediaCommand, seekTo, calibrate } = media;
  const {
    clipboardHistory,
    copyClipboardHistoryItem,
    toggleClipboardHistoryFavorite,
    updateClipboardHistoryItemNote,
    deleteClipboardHistoryItem,
    deleteClipboardHistoryItems,
  } = clipboard;
  return (
    <>
      {page === "settings" && (
        <div className="island-settings">
          <LazySettingsPanel
            settings={settings}
            onSettingsChange={onSettingsChange}
            systemNotifications={systemNotifications}
            detached={detachedSettings}
            onDetachedChange={onDetachedSettingsChange}
            onContentHeight={onSettingsHeight}
          />
        </div>
      )}
      {page === "qq" && (
        <div className="message-panel">
          <MessagesPanel controller={systemNotifications} />
        </div>
      )}
      {page === "plugins" && (
        <div className="message-panel">
          <PluginsPanel filter={pluginFilter} />
        </div>
      )}
      {page === "music" && (
        <MusicPlayerPanel
          mediaState={mediaState}
          isTrackChanging={isMediaTrackChanging}
          commandError={mediaCommandError}
          onOpenSettings={() => openSettingsWindow("music")}
          onPlayPause={() => void runMediaCommand("media_play_pause")}
          onNext={() => void runMediaCommand("media_next")}
          onPrevious={() => void runMediaCommand("media_previous")}
          onSeek={(positionMs) => void seekTo(positionMs)}
          onCalibrate={calibrate}
          lyricsSettings={settings}
          wavesStill={settings.musicWavesStillWithSystem}
          sources={media.sources}
          pinnedSourceId={media.pinnedSourceId}
          onSelectSource={media.selectSource}
        />
      )}
      {page === "clipboard" && (
        <ClipboardHistoryPanel
          snapshot={clipboardHistory}
          onCopyItem={copyClipboardHistoryItem}
          onToggleFavorite={(id) => void toggleClipboardHistoryFavorite(id)}
          onUpdateNote={updateClipboardHistoryItemNote}
          onDeleteItem={(id) => void deleteClipboardHistoryItem(id)}
          onDeleteItems={deleteClipboardHistoryItems}
        />
      )}
      {page === "translation" && <TranslationPanel isOpen={mode === "expanded"} onOpenSettings={() => openSettingsWindow("translation")} />}
      {page === "system" && <SystemPanel active={mode === "expanded"} />}
      {page === "weather" && <WeatherPanel active={mode === "expanded"} onChooseCity={() => openSettingsWindow("weather")} />}
      {page === "controls" && (
        <ControlsPanel
          active={mode === "expanded"}
          music={settings.musicEnabled ? {
            playing: mediaState.playbackStatus === "playing",
            title: mediaState.title,
            canPrevious: !mediaState.available || mediaState.canPrevious,
            canNext: !mediaState.available || mediaState.canNext,
            onPlayPause: () => void runMediaCommand("media_play_pause"),
            onNext: () => void runMediaCommand("media_next"),
            onPrevious: () => void runMediaCommand("media_previous"),
          } : undefined}
          alwaysDisplay={{ on: !settings.autoTuck, onToggle: () => onSettingsChange({ ...settings, autoTuck: !settings.autoTuck }) }}
          onContentHeight={onControlsHeight}
          onScreenshot={onScreenshot}
        />
      )}
      {page === "shelf" && <FileShelfPanel shelf={fileShelf} isDropTarget={isShelfDropping} revealOnDoubleClick={settings.shelfDoubleClick === "reveal"} />}
      {page === "todo" && (
        <TodoNotebook
          {...notebookProps}
          enableTodoReorder={settings.enableTodoReorder}
          scrollStartRows={getTodoScrollStartRows(settings.maxPanelHeight)}
        />
      )}
    </>
  );
}
