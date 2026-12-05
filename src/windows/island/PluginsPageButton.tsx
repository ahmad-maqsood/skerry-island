import type { ButtonHTMLAttributes } from "react";
import { Puzzle } from "lucide-react";
import { usePluginFeed } from "../../features/plugins";
import { useTranslation } from "../../i18n";

type PluginsPageButtonProps = {
  /** The header's classes for a page button (colour, icon or capsule, active, dragging). */
  className: string;
  active: boolean;
  showIcon: boolean;
  /** What dragging the button into another place needs (see usePointerReorder). */
  dragProps: ButtonHTMLAttributes<HTMLButtonElement> & { "data-reorder-id": string };
  onOpen: (event: { stopPropagation: () => void }) => void;
};

/** The header's button for the Plugins page, with a dot while a plugin has a notification. */
export function PluginsPageButton({ className, active, showIcon, dragProps, onOpen }: PluginsPageButtonProps) {
  const t = useTranslation().messages;
  const count = usePluginFeed().notifications.length;
  return (
    <button
      className={className}
      type="button"
      aria-label={count > 0 ? `${t.pluginsTitle}: ${t.notificationsCount(count)}` : t.pluginsTitle}
      aria-pressed={active}
      data-tip={t.pluginsTitle}
      {...dragProps}
      onClick={onOpen}
    >
      {showIcon && <Puzzle size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />}
      {count > 0 && <span className="island-message-button__dot" aria-hidden="true" />}
    </button>
  );
}
