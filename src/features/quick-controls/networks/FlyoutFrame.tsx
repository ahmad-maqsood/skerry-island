import type { ReactNode } from "react";
import { ChevronLeft, LoaderCircle, RefreshCw } from "lucide-react";
import { useTranslation } from "../../../i18n";
import "./NetworkFlyout.css";

/** The header and body the flyouts share: a back button, the title and, for a search, a search again button. */
export function FlyoutFrame({ title, busy = false, onBack, onRefresh, children }: {
  title: string;
  /** A search is running: the refresh icon spins and the button waits. */
  busy?: boolean;
  onBack: () => void;
  onRefresh?: () => void;
  children: ReactNode;
}): ReactNode {
  const text = useTranslation().controls.networks;
  return (
    <div className="network-flyout">
      <div className="network-flyout__head">
        <button className="network-flyout__icon-button" type="button" onClick={onBack} aria-label={text.back}>
          <ChevronLeft size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <h2 className="network-flyout__title">{title}</h2>
        {onRefresh && (
          <button className="network-flyout__icon-button" type="button" onClick={onRefresh} disabled={busy} aria-label={text.refresh}>
            {busy ? <LoaderCircle className="network-flyout__spin" size={14} strokeWidth={2.2} aria-hidden="true" /> : <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />}
          </button>
        )}
      </div>
      <div className="network-flyout__body">{children}</div>
    </div>
  );
}
