import { TriangleAlert } from "lucide-react";
import "./SettingsNotice.css";

/**
 * A short caution at the top of a settings page, above its groups. Use it for something that
 * concerns the whole page; a note about one group belongs in that group's footer instead.
 */
export function SettingsNotice({ title, children }: { title: string; children: string }) {
  return (
    <aside className="settings-notice" role="note">
      <TriangleAlert className="settings-notice__icon" size={16} aria-hidden="true" />
      <div className="settings-notice__text">
        <h2 className="settings-notice__title">{title}</h2>
        <p className="settings-notice__body">{children}</p>
      </div>
    </aside>
  );
}
