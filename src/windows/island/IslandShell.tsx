import { isGlass } from "../../features/appearance/settings";
import { isFloatingShape } from "../../features/appearance/islandShape";
import type { ReactNode } from "react";
import type { CollapsedItem, CollapsedSlot, IslandShape, Material, PageButtonStyle, PageDot, TuckStyle } from "../../features/appearance/types";
import type { MediaState } from "../../features/media/api";
import { MusicBackdrop } from "../../features/media/MusicBackdrop";
import { floorPetsAllowed, useMemoryOptimization } from "../../features/memory-optimization";
import type { MessagePreview } from "../../features/messages/messagePreview";
import type { SystemNotificationsController } from "../../features/messages/system-notifications/useSystemNotifications";
import { FloorCat, usePixelCatDog, usePixelCatExpanded } from "../../features/pixel-cat";
import { useTranslation } from "../../i18n";
import type { IslandFeatures } from "./features";
import { IslandCollapsedBar } from "./IslandCollapsedBar";
import { IslandHeader } from "./IslandHeader";
import { FocusModeOrbit } from "./FocusModeOrbit";
import { KeepAwakeGlow } from "./KeepAwakeGlow";
import type { IslandMode, IslandPage, NativeGlassState } from "./types";
import { useGlassPointer } from "./useGlassPointer";
import { useSettledActive } from "./useSettledActive";
import { useIslandPreparing } from "./useIslandPreparing";
import { useMotionLayer } from "./useMotionLayer";
import { usePageFadeIn } from "./usePageFadeIn";
import type { LyricsSettings } from "../../features/media/lyrics/useLyrics";
import type { TodoTimer } from "../../features/todos/timer";
import type { TodoRotationDisplay } from "./CollapsedTodoContent";
import type { NoticeSize } from "./noticeLayout";
import "./IslandShell.css";
import "./IslandAnimationPause.css";
import "./IslandPageText.css";
import "./IslandGlass.css";
import "./IslandGlassColour.css";
import "./IslandGraphite.css";
import "./IslandMidnight.css";
import "./IslandOnyx.css";
import "./IslandPill.css";
import "./IslandTuckStyle.css";
import { useTuckMorph } from "./useTuckMorph";

type IslandShellProps = {
  systemNotifications: SystemNotificationsController;
  onOpenMessages: () => void;
  /** The newest message preview to show on the collapsed island (useIslandNotices), or null. */
  preview: MessagePreview | null;
  /** The size the adaptive preview grew the island to (useMessageNotice), or null. */
  notice: NoticeSize | null;
  mode: IslandMode;
  page: IslandPage;
  /** The open page's height (unscaled); a change resizes the shape around the panel. */
  expandedHeight: number;
  material: Material;
  nativeGlassState: NativeGlassState;
  isTucked: boolean;
  /** App pop-ups are waiting for a focus session: the ball circles the edge. */
  focusing?: boolean;
  /** Slid out by a pop-up and due straight back: the bar keeps to the pop-up until it has tucked. */
  peekedForMessage?: boolean;
  /** How the island looks while tucked: its own rim (edge), a short line, or nothing. */
  tuckStyle: TuckStyle;
  topEdgeShoulders: boolean;
  positionLocked: boolean;
  /** Moved away from its default place by a drag or the margin; a floating shape floats without that. */
  isDetached: boolean;
  islandShape?: IslandShape;
  showCollapsedText: boolean;
  collapsedTaskTitle: string | null;
  todoTimer?: TodoTimer | null;
  todoRotation?: TodoRotationDisplay | null;
  collapsedTodoCount: number | null;
  /** Which of the lyric line and a todo the collapsed island's text shows, if any. */
  collapsedItem: CollapsedItem | null;
  /** The pill design with nothing going on (pillIdle.ts). */
  idlePill?: boolean;
  wavesStill?: boolean;
  collapsedLayout: readonly CollapsedSlot[];
  /** The playing song's cover for the collapsed island, or null when it is not shown. */
  collapsedCover: string | null;
  /** Where the collapsed island's lyric line comes from. */
  lyricsSettings: LyricsSettings & { lyricsOffsetMs: number };
  /** Order of the header's page dots, and saving a new one after a drag. */
  pageOrder: PageDot[];
  pageButtonStyle: PageButtonStyle;
  onPageOrderChange: (order: PageDot[]) => void;
  mediaState: MediaState;
  /** Modules switched on; the header and collapsed bar hide the rest. */
  features: IslandFeatures;
  /** Files on the shelf for the collapsed bar, or null when it does not show them. */
  shelfCount: number | null;
  onOpenPage: (page: IslandPage) => void;
  /** Opens the island on its first page. */
  onExpand: () => void;
  onWindowDragStart: () => void;
  onCollapse: () => void;
  onResetPosition: () => void;
  /** Null with "Show minimize button" off, which hides the minimize buttons. */
  onMinimize: (() => void) | null;
  /** Null while translation is switched off, which hides its button. */
  onOpenTranslator: (() => void) | null;
  /** One line from the selection shortcut, shown on the collapsed island, or null. */
  onOpenSettings: () => void;
  onReveal: () => void;
  /** Set while the tucked island is held at the edge: a click on it brings it out. */
  onReleaseHold?: (() => void) | null;
  onPageChange: (page: IslandPage) => void;
  /** Buttons of the open page, first among the window actions. */
  pageActions?: ReactNode;
  children: ReactNode;
};

export function IslandShell({
  systemNotifications,
  onOpenMessages,
  preview,
  notice,
  mode,
  page,
  expandedHeight,
  material,
  nativeGlassState,
  isTucked,
  focusing = false,
  peekedForMessage = false,
  tuckStyle,
  topEdgeShoulders,
  positionLocked,
  isDetached,
  islandShape = "notch",
  showCollapsedText,
  collapsedTaskTitle,
  todoTimer = null,
  todoRotation = null,
  collapsedTodoCount,
  collapsedItem,
  idlePill = false,
  wavesStill = false,
  collapsedLayout,
  collapsedCover,
  lyricsSettings,
  pageOrder,
  pageButtonStyle,
  onPageOrderChange,
  mediaState,
  features,
  shelfCount,
  onOpenPage,
  onExpand,
  onWindowDragStart,
  onCollapse,
  onResetPosition,
  onMinimize,
  onOpenTranslator,
  onOpenSettings,
  onReveal,
  onReleaseHold = null,
  onPageChange,
  pageActions,
  children,
}: IslandShellProps) {
  const t = useTranslation();
  const isExpanded = mode === "expanded";
  // Memory optimization hides the floor pets without touching their own switches, so they return when it is off.
  const petsAllowed = floorPetsAllowed(useMemoryOptimization());
  // Its own switch: the cat on the floor of the open island, whatever the collapsed bar shows.
  const floorCat = usePixelCatExpanded() && petsAllowed;
  const floorDog = usePixelCatDog() && petsAllowed;
  const glass = isGlass(material);
  const floating = isFloatingShape(islandShape);
  // Liquid glass and prism catch the pointer's light; aurora and prism draw a rim (and a streak) too.
  const tracksPointer = material === "liquidGlass" || material === "prism";
  const hasRim = glass && material !== "frostedGlass";
  const { handleGlassPointerMove, resetGlassPointer } = useGlassPointer(tracksPointer);
  const isPreparing = useIslandPreparing(isExpanded);
  const tuckMorphClass = useTuckMorph(isTucked, tuckStyle);
  const contentRef = usePageFadeIn<HTMLDivElement>(page, mode);
  const panelRef = useMotionLayer<HTMLDivElement>(mode, page, expandedHeight);
  const petsActive = useSettledActive(isExpanded && !isTucked);
  const notificationCount = systemNotifications.snapshot.items.length;
  const className = [
    "island",
    `island--${mode}`,
    `island--${page}`,
    `island--material-${material}`,
    isPreparing && !isExpanded ? "island--preparing" : "",
    isDetached || floating ? "island--detached" : "island--docked",
    floating ? "island--capsule" : "",
    islandShape === "pill" ? "island--pill" : "",
    isTucked ? "island--tucked" : "",
    onReleaseHold ? "island--held" : "",
    tuckMorphClass,
    topEdgeShoulders && !floating ? "island--shoulders" : "",
    glass ? `island--glass-${nativeGlassState}` : "",
    "island--title-hidden",
    notice && !isExpanded ? "island--notice" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const collapsedLabel = showCollapsedText
    ? todoTimer
      ? t.todo.actionOnTask(todoTimer.notified ? t.todo.timeUp : t.todo.countdown, collapsedTaskTitle ?? "")
      : collapsedTaskTitle
      ? collapsedTaskTitle
      : collapsedTodoCount !== null
        ? t.island.pendingTodos(collapsedTodoCount)
        : "Skerry"
    : "Skerry";

  return (
    <section
      className={className}
      aria-label={collapsedLabel}
      onClick={(event) => {
        if (onReleaseHold) {
          onReleaseHold();
          return;
        }
        if (!isExpanded && event.target === event.currentTarget) {
          onExpand();
        }
      }}
      onPointerMove={handleGlassPointerMove}
      onPointerLeave={resetGlassPointer}
      onMouseEnter={() => {
        if (isTucked) {
          onReveal();
        }
      }}
    >
      <span className="island__shoulders" aria-hidden="true" />
      {glass && <span className="island__glass-shadow" aria-hidden="true" />}
      <div className="island__surface">
        {/* Outside .island__glass, whose top fades out when attached (IslandTopEdge.css). */}
        {glass && <div className="island__glass-backdrop" aria-hidden="true"><canvas /></div>}
        {glass && (
          <div className="island__glass" aria-hidden="true">
            {hasRim && <span className="island__glass-refraction" />}
            {hasRim && <span className="island__glass-highlight" />}
          </div>
        )}
        {page === "music" && features.music && <MusicBackdrop mediaState={mediaState} />}
        <IslandCollapsedBar
          systemNotifications={systemNotifications}
          preview={preview}
          noticeReader={notice?.reader ? { scrolls: notice.scrolls } : null}
          isExpanded={isExpanded}
          isTucked={isTucked}
          peekedForMessage={peekedForMessage}
          positionLocked={positionLocked}
          showCollapsedText={showCollapsedText}
          collapsedLabel={collapsedLabel}
          collapsedTaskTitle={collapsedTaskTitle}
          todoTimer={todoTimer}
          todoRotation={todoRotation}
          collapsedTodoCount={collapsedTodoCount}
          collapsedItem={collapsedItem}
          idlePill={idlePill}
          wavesStill={wavesStill}
          collapsedLayout={collapsedLayout}
          collapsedCover={collapsedCover}
          lyricsSettings={lyricsSettings}
          mediaState={mediaState}
          showMusic={features.music}
          weatherOpensTab={features.weather}
          shelfCount={shelfCount}
          onOpenPage={onOpenPage}
          onExpand={onExpand}
          onWindowDragStart={onWindowDragStart}
          onMinimize={onMinimize}
        />

        <div
          ref={panelRef}
          id="island-panel"
          className="island__expanded"
          aria-hidden={!isExpanded}
          inert={!isExpanded}
        >
          <IslandHeader
            isExpanded={isExpanded && !isTucked}
            page={page}
            features={features}
            pageOrder={pageOrder}
            pageButtonStyle={pageButtonStyle}
            onPageOrderChange={onPageOrderChange}
            isDetached={isDetached}
            notificationCount={notificationCount}
            onPageChange={onPageChange}
            onCollapse={onCollapse}
            onOpenSettings={onOpenSettings}
            onOpenMessages={onOpenMessages}
            onOpenTranslator={onOpenTranslator}
            onResetPosition={onResetPosition}
            onMinimize={onMinimize}
            pageActions={pageActions}
          />
          <div ref={contentRef} className="island__content">{children}</div>
          {/* Outside the page, so it is one cat for every tab: switching tabs does not restart it. */}
          {(floorCat || floorDog) && <FloorCat active={petsActive} withCat={floorCat} withDog={floorDog} />}
        </div>
      </div>
      <KeepAwakeGlow />
      <FocusModeOrbit focusing={focusing} />
    </section>
  );
}
