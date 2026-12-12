import { Component, type ErrorInfo, type ReactNode } from "react";
import { useTranslation } from "../i18n";
import "./WindowErrorBoundary.css";

function WindowErrorFallback() {
  const text = useTranslation().common;
  return (
    <div className="window-error" role="alert">
      <strong className="window-error-title">{text.windowErrorTitle}</strong>
      <span className="window-error-hint">{text.windowErrorHint}</span>
      <button type="button" className="window-error-reload" onClick={() => window.location.reload()}>
        {text.windowErrorReload}
      </button>
    </div>
  );
}

/**
 * Last line of defence for a whole window. Without it a render error unmounts the root and leaves a
 * blank, always-on-top, transparent window with no way to recover. Page-level boundaries (for example
 * windows/settings/SettingsErrorBoundary.tsx) catch first; this one only sees what they miss.
 * React only supports error boundaries as classes; the fallback above is a normal component so it can
 * use the translations.
 */
export class WindowErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // The diagnostic log mirrors console errors (features/diagnostics/appLogCapture.ts).
    console.error("A window failed to render", error, info.componentStack);
  }

  render() {
    return this.state.failed ? <WindowErrorFallback /> : this.props.children;
  }
}
