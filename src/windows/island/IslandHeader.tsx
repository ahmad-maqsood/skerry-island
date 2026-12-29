import { useCallback, type ReactNode } from "react";
import { usePointerReorder } from "../../components/reorder/usePointerReorder";
import { PAGE_ICONS } from "../../features/appearance/pageIcons";
import type { PageButtonStyle, PageDot } from "../../features/appearance/types";
import { RotateCcw, Settings } from "lucide-react";
import { useUpdatePending } from "../../features/updater/useUpdatePending";
import { CollapsedClock, useClockWeather } from "../../features/weather";
import { useTranslation } from "../../i18n";
import { PluginsPageButton } from "./PluginsPageButton";
import { completePageOrder } from "../../features/appearance/settingsLimits";
import type { IslandFeatures } from "./features";
import type { IslandPage } from "./types";
import "./IslandHeader.css";
import "./IslandUpdateDot.css";
import "../../components/MinimizeDot.css";

type IslandHeaderProps = {
  isExpanded: boolean;
  page: IslandPage;
  features: IslandFeatures;
  /** Order of the page dots; a drag saves a new one. */
  pageOrder: PageDot[];
  pageButtonStyle: PageButtonStyle;
  onPageOrderChange: (order: PageDot[]) => void;
  isDetached: boolean;
  notificationCount: number;
  onPageChange: (page: IslandPage) => void;
  onCollapse: () => void;
  onOpenSettings: () => void;
  onOpenMessages: () => void;
  /** Opens translation (its island page or its own window); null when translation is off. */
  onOpenTranslator: (() => void) | null;
  onResetPosition: () => void;
  /** False when minimizing tucks the island to the top edge instead. */
  /** Null hides the minimize button ("Show minimize button" off). */
  onMinimize: (() => void) | null;
  /** Buttons of the open page, first among the window actions. */
  pageActions?: ReactNode;
};

/**
 * Header of the expanded island: optional title, page dots (translation, notifications and plugins
 * among them, all draggable), collapse target and window actions.
 */
export function IslandHeader({
  isExpanded,
  page,
  features,
  pageOrder,
  pageButtonStyle,
  onPageOrderChange,
  isDetached,
  notificationCount,
  onPageChange,
  onCollapse,
  onOpenSettings,
  onOpenMessages,
  onOpenTranslator,
  onResetPosition,
  onMinimize,
  pageActions,
}: IslandHeaderProps) {
  const t = useTranslation();
  const updatePending = useUpdatePending();
  const clock = useClockWeather().settings;
  const showIcons = pageButtonStyle === "icon";
  const messageBadgeLabel = t.messages.notificationsCount(notificationCount);
  // The page dots, in the order the user dragged them into; a dot can be dragged sideways.
  // Translation has one while it is on, also when it opens in its own window. So do notifications
  // (the bell) and plugins (the puzzle), which sit after the others until dragged elsewhere.
  const dots = completePageOrder(pageOrder).filter((dot) => (dot === "translation" ? onOpenTranslator !== null : features[dot]));
  const dotLabels = {
    todo: t.island.todoList,
    music: t.island.music,
    clipboard: t.island.clipboardHistory,
    shelf: t.island.shelf,
    translation: t.translator.title,
    system: t.systemMonitor.title,
    controls: t.controls.title,
    weather: t.island.pageNames.weather,
    qq: t.messages.label(messageBadgeLabel),
    plugins: t.messages.pluginsTitle,
  };
  // The tooltip names; notifications and plugins are named by the messages section.
  const dotTips = { ...t.island.pageNames, qq: t.messages.title, plugins: t.messages.pluginsTitle };
  const reorderDots = useCallback(
    (next: PageDot[]) => onPageOrderChange(completePageOrder([...next, ...pageOrder.filter((dot) => !next.includes(dot))])),
    [onPageOrderChange, pageOrder],
  );
  const { containerRef: dotsRef, itemProps: dotProps, draggingId: draggingDot, wasDragged: wasDotDragged } =
    usePointerReorder(dots, reorderDots, "x");
  return (
    <header className="island__header island__header--no-title">
      <div
        className="editor-dots"
        aria-label={t.island.editor}
        ref={(node) => { dotsRef.current = node; }}
      >
        {dots.map((dot) => {
          const Icon = PAGE_ICONS[dot];
          const classes = [
            "dot-button",
            `dot-button--${dot}`,
            // The colour and the badge position the bell and the puzzle have always had.
            dot === "qq" || dot === "plugins" ? "dot-button--messages" : "",
            showIcons ? "dot-button--icon" : "dot-button--capsule",
            page === dot ? "dot-button--active" : "",
            draggingDot === dot ? "dot-button--dragging" : "",
          ].filter(Boolean).join(" ");
          const open = (event: { stopPropagation: () => void }) => {
            event.stopPropagation();
            // The click that ends dragging a dot to a new place does not open its page.
            if (wasDotDragged()) return;
            if (dot === "translation") onOpenTranslator?.();
            else if (dot === "qq") onOpenMessages();
            else onPageChange(dot);
          };
          if (dot === "plugins") {
            return <PluginsPageButton key={dot} className={classes} active={page === dot} showIcon={showIcons} dragProps={dotProps(dot)} onOpen={open} />;
          }
          return (
            <button
              key={dot}
              className={classes}
              type="button"
              aria-label={dot === "todo" && updatePending ? t.island.todoListWithUpdate : dotLabels[dot]}
              aria-current={dot !== "qq" && page === dot ? "page" : undefined}
              aria-pressed={dot === "qq" ? page === dot : undefined}
              data-tip={dotTips[dot]}
              {...dotProps(dot)}
              onClick={open}
            >
              {showIcons && <Icon size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />}
              {dot === "todo" && updatePending && <span className="island-update-dot" aria-hidden="true" />}
              {dot === "qq" && notificationCount > 0 && <span className="island-message-button__dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <button
        className="island__collapse-target"
        type="button"
        aria-label={t.island.collapseIsland}
        data-window-drag="false"
        onClick={onCollapse}
      />

      <div className="window-actions">
        {pageActions}
        {clock.showExpandedClock && (
          <CollapsedClock
            active={isExpanded}
            hourFormat={clock.hourFormat}
            showSeconds={clock.showSeconds}
            showDateOnHover={clock.showDateOnHover}
          />
        )}
        <button
          className={`icon-button island-settings-button${page === "settings" ? " island-settings-button--active" : ""}`}
          type="button"
          aria-label={t.settings.title}
          aria-pressed={page === "settings"}
          onClick={(event) => {
            event.stopPropagation();
            onOpenSettings();
          }}
        >
          <Settings size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />
        </button>
        {/* Only once the island has been moved: at its default place the button would do nothing. */}
        {isDetached && (
          <button
            className="icon-button island-reset-button island-reset-button--available"
            type="button"
            aria-label={t.island.resetPositionLabel}
            onClick={(event) => {
              event.stopPropagation();
              onResetPosition();
            }}
          >
            <RotateCcw size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />
          </button>
        )}
        {onMinimize && (
          <button
            className="minimize-dot island-header-minimize"
            type="button"
            aria-label={t.island.tuckToTop}
            title={t.island.tuckToTop}
            onClick={(event) => {
              event.stopPropagation();
              onMinimize();
            }}
          />
        )}
      </div>
    </header>
  );
}
