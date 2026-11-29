import { SettingsLinkButton } from "../../components/settings/SettingsLinkButton";
import { useTranslation } from "../../i18n";
import type { PillExtra } from "./pillExtras";
import "./PillNotice.css";

/** The small pop-up saying what choosing the pill switched off; it stays until dismissed. */
export function PillNotice({ turnedOff, onUndo, onDismiss }: { turnedOff: readonly PillExtra[]; onUndo: () => void; onDismiss: () => void }) {
  const text = useTranslation().settings.appearance.pillNotice;
  return (
    <div className="pill-notice" role="status">
      <strong className="pill-notice__title">{text.title}</strong>
      <p className="pill-notice__body">{text.body(turnedOff.map((extra) => text.extras[extra]).join(", "))}</p>
      <div className="pill-notice__actions">
        <SettingsLinkButton onClick={onUndo}>{text.undo}</SettingsLinkButton>
        <SettingsLinkButton onClick={onDismiss}>{text.dismiss}</SettingsLinkButton>
      </div>
    </div>
  );
}
