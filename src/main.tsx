import React, { type ReactNode } from "react";
import ReactDOM from "react-dom/client";
import "./styles/tokens.css";
import "./styles/fonts.css";
import "./styles/base.css";
import { I18nProvider, loadLocale, TRANSLATIONS } from "./i18n";
import { WindowErrorBoundary } from "./components/WindowErrorBoundary";
import { installSameWindowStorageEvents } from "./lib/sameWindowStorageEvents";
import { shouldPreventContextMenu } from "./lib/contextMenu";
import { applyDocumentTheme } from "./features/appearance/useDocumentTheme";
import { loadSettings } from "./features/appearance/storage";
import { captureFirstLaunch } from "./features/onboarding/firstLaunch";
import { installAppLogCapture } from "./features/diagnostics/appLogCapture";
import { restoreConfigBeforeMount } from "./features/config-transfer/bootstrap";

const windowKind = new URLSearchParams(window.location.search).get("window");
// First, so errors while the window starts are in the diagnostic log when it is on.
installAppLogCapture();

/**
 * The root of this window. Each window loads only its own code (a separate chunk), not the island,
 * the settings pages and everything else the other windows need, which every window's renderer
 * would otherwise parse and keep in memory.
 */
async function loadWindowRoot(kind: string | null): Promise<ReactNode> {
  if (kind === "translation") {
    const { TranslationWindow } = await import("./windows/translation/TranslationWindow");
    return <TranslationWindow />;
  }
  if (kind === "settings") {
    const { SettingsWindow } = await import("./windows/settings/SettingsWindow");
    return <SettingsWindow />;
  }
  if (kind === "clipboard") {
    const { ClipboardWindow } = await import("./windows/clipboard/ClipboardWindow");
    return <ClipboardWindow />;
  }
  if (kind?.startsWith("widget-")) {
    const { WidgetWindow } = await import("./windows/widgets/WidgetWindow");
    return <WidgetWindow kind={kind} />;
  }
  const { IslandApp } = await import("./windows/island/IslandApp");
  return <IslandApp />;
}

async function mountApp() {
  await restoreConfigBeforeMount();
  // Before loading the settings, which may save them on a first launch.
  captureFirstLaunch();
  // Before the first paint, so no window shows a frame in the wrong colour scheme.
  applyDocumentTheme(loadSettings());

  window.addEventListener("contextmenu", (event) => {
    const target = event.target instanceof Element ? event.target
      : event.target instanceof Node ? event.target.parentElement : null;
    if (shouldPreventContextMenu(target, Boolean(window.getSelection()?.toString()))) event.preventDefault();
  }, true);

  if (windowKind === null) {
    const { trackIslandTopEdge } = await import("./windows/island/topEdge");
    trackIslandTopEdge();
    // Settings can be shown inside the island, which then shares this window with it.
    installSameWindowStorageEvents();
  }

  window.addEventListener(
    "pointerdown",
    () => {
      document.documentElement.dataset.inputModality = "pointer";
    },
    true,
  );

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Tab") {
        document.documentElement.dataset.inputModality = "keyboard";
      }
    },
    true,
  );

  // Loaded before the first render, so the window shows no loading state of its own.
  const root = await loadWindowRoot(windowKind);
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <I18nProvider>
        <WindowErrorBoundary>{root}</WindowErrorBoundary>
      </I18nProvider>
    </React.StrictMode>,
  );
}

void mountApp().catch((error) => {
  console.error("Application startup failed", error);
  const root = document.getElementById("root");
  if (root) root.textContent = TRANSLATIONS[loadLocale()].settings.configTransfer.startupFailed;
});
