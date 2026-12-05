import type { PointerEventHandler } from "react";
import type { MessagePreview } from "../../features/messages/messagePreview";
import { MessageSourceIcon } from "../../features/messages/MessageSourceIcon";
import { usePluginAlerts } from "../../features/plugins";
import { useTranslation } from "../../i18n";
import "./PluginAlertBar.css";

type DragHandlers = {
  onPointerDown: PointerEventHandler<HTMLElement>;
  onPointerMove: PointerEventHandler<HTMLElement>;
  onPointerUp: PointerEventHandler<HTMLElement>;
  onPointerCancel: PointerEventHandler<HTMLElement>;
};

/** The collapsed island while a plugin alert waits: its text opens the Plugins page, the button ends it. */
export function PluginAlertBar({ preview, drag, onOpen }: { preview: MessagePreview; drag: DragHandlers; onOpen: () => void }) {
  const t = useTranslation().messages;
  const { alerts, markSeen } = usePluginAlerts();
  const alert = preview.alert;
  if (!alert) return null;
  return (
    <div className="plugin-alert" role="alert">
      <span className="plugin-alert__icon" {...drag}>
        <MessageSourceIcon name={preview.appDisplayName} size={16} kind={preview.kind} />
      </span>
      <button className="plugin-alert__text" type="button" onClick={(event) => { event.stopPropagation(); onOpen(); }}>
        <strong>{preview.title}</strong> · {preview.body}
      </button>
      {alert.more > 0 && <span className="plugin-alert__more">+{alert.more}</span>}
      <button
        className="plugin-alert__seen"
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          const item = alerts.find((candidate) => `${candidate.pluginId}/${candidate.id}` === alert.key);
          if (item) markSeen(item);
        }}
      >
        {t.markSeen}
      </button>
    </div>
  );
}
