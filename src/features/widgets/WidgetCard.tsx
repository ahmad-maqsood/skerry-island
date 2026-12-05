import type { ReactNode } from "react";
import { useWidgets } from "./useWidgets";
import { useWidgetPosition } from "./useWidgetPosition";
import "./WidgetCard.css";

/** The face of a card widget. It drags from anywhere but its buttons. */
export function WidgetCard({ title, children }: { title: string; children: ReactNode }) {
  useWidgetPosition();
  const locked = useWidgets().state?.locked ?? false;
  return (
    <section className={locked ? "widget-card widget-card--locked" : "widget-card"} data-tauri-drag-region={locked ? undefined : true} aria-label={title}>
      <div className="widget-card__title">{title}</div>
      <div className="widget-card__body">{children}</div>
    </section>
  );
}
