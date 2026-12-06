import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "../../i18n";
import "./SettingsResetButton.css";

// An unanswered confirmation falls back so a stray click later cannot reset.
const CONFIRM_TIMEOUT_MS = 4_000;

/**
 * "Reset page" in a settings page's title row: the first click asks, the second resets. `hint` says
 * what the reset leaves alone; it is the tooltip and what a screen reader hears on the confirmation.
 */
export function SettingsResetButton({ onReset, hint }: { onReset: () => void; hint: string }) {
  const text = useTranslation().settings.resetPage;
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timeout = window.setTimeout(() => setConfirming(false), CONFIRM_TIMEOUT_MS);
    return () => window.clearTimeout(timeout);
  }, [confirming]);

  if (!confirming) {
    return (
      <button className="settings-reset" type="button" title={hint} onClick={() => setConfirming(true)}>
        <RotateCcw size={13} strokeWidth={2.4} aria-hidden="true" />
        <span>{text.label}</span>
      </button>
    );
  }

  return (
    <div className="settings-reset__confirm" role="group" aria-label={hint} title={hint}>
      <button
        className="settings-reset settings-reset--danger"
        type="button"
        autoFocus
        onClick={() => {
          setConfirming(false);
          onReset();
        }}
      >
        <span>{text.confirm}</span>
      </button>
      <button className="settings-reset" type="button" onClick={() => setConfirming(false)}>
        <span>{text.cancel}</span>
      </button>
    </div>
  );
}
