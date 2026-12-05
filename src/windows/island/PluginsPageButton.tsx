import { Puzzle } from "lucide-react";
import { usePluginFeed } from "../../features/plugins";
import { useTranslation } from "../../i18n";

/** The header's button for the Plugins page, with a dot while a plugin has a notification. */
export function PluginsPageButton({ active, showIcon, onOpen }: { active: boolean; showIcon: boolean; onOpen: () => void }) {
  const t = useTranslation().messages;
  const count = usePluginFeed().notifications.length;
  return (
    <button
      className={[
        "dot-button",
        "dot-button--messages",
        showIcon ? "dot-button--icon" : "dot-button--capsule",
        active ? "dot-button--active" : "",
      ].filter(Boolean).join(" ")}
      type="button"
      aria-label={count > 0 ? `${t.pluginsTitle}: ${t.notificationsCount(count)}` : t.pluginsTitle}
      aria-pressed={active}
      data-tip={t.pluginsTitle}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
    >
      {showIcon && <Puzzle size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />}
      {count > 0 && <span className="island-message-button__dot" aria-hidden="true" />}
    </button>
  );
}
