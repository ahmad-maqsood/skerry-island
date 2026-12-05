import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import type { WidgetBackdrop } from "./clock/ink";

/** Mirrors WidgetsState in src-tauri/src/widgets/model.rs. */
export type WidgetsState = { clock: boolean; focus: boolean; locked: boolean };
/** The widgets that can be switched on; each has a window labelled `widget-<id>`. */
export type WidgetId = "clock" | "focus";
/** CHANGED_EVENT in src-tauri/src/widgets/mod.rs. */
const WIDGETS_CHANGED_EVENT = "widgets-changed";

export function getWidgets() {
  return invoke<WidgetsState>("get_widgets");
}

export function setWidget(widget: WidgetId, enabled: boolean) {
  return invoke<WidgetsState>("set_widget", { widget, enabled });
}

/** Holds every widget where it is, or lets them be dragged again. */
export function setWidgetsLocked(locked: boolean) {
  return invoke<WidgetsState>("set_widgets_locked", { locked });
}

/** Fires when any widget is switched on or off, or the position lock changes; resolves to the unlisten function. */
export function listenWidgetsChanged(handler: (state: WidgetsState) => void) {
  return listen<WidgetsState>(WIDGETS_CHANGED_EVENT, (event) => handler(event.payload));
}

/** Keeps where the widget is now, for the next start. */
export function saveWidgetPosition() {
  return invoke<void>("save_widget_position");
}

/** What is behind the widget right now; null where the desktop cannot be read. */
export function sampleWidgetBackdrop() {
  return invoke<WidgetBackdrop | null>("sample_widget_backdrop");
}

/** Fires as the widget's own window is dragged; resolves to the unlisten function. */
export function listenWidgetMoved(handler: () => void) {
  return getCurrentWindow().onMoved(() => handler());
}

/** Sizes the widget's own window, in logical pixels; its top left corner stays where it is. */
export function resizeWidget(width: number, height: number) {
  return getCurrentWindow().setSize(new LogicalSize(width, height));
}
