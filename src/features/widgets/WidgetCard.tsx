import type { ReactNode } from "react";
import { useWidgetPosition } from "./useWidgetPosition";
import "./WidgetCard.css";

/** The face of a card widget. It drags from anywhere but its buttons. */
export function WidgetCard({ title, children }: { title: string; children: ReactNode }) {
  useWidgetPosition();
  return (
    <section className="widget-card" data-tauri-drag-region aria-label={title}>
      <div className="widget-card__title">{title}</div>
      <div className="widget-card__body">{children}</div>
    </section>
  );
}
