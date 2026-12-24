import { act } from "react";
import { createRoot } from "react-dom/client";
import { emit } from "@tauri-apps/api/event";
import { useMusicShortcutRegistration } from "../../src/features/media/useMusicShortcuts";
import { mediaShortcutCalls } from "./settingsMocks";

/** A second root stands in for the main webview, which registers keys before Settings opens. */
function Registration({ enabled }: { enabled: boolean }) { useMusicShortcutRegistration(enabled); return null; }

export async function checkMusicShortcuts(check: (value: unknown, message: string) => void, openPage: (category: string) => Promise<void>) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const render = (enabled: boolean) => act(async () => root.render(<Registration enabled={enabled} />));
  const stored = () => JSON.parse(localStorage.getItem("skerry-music-shortcuts") ?? "{}") as Record<string, string>;
  const lastCall = () => mediaShortcutCalls[mediaShortcutCalls.length - 1];
  const group = (title: string) => [...document.querySelectorAll<HTMLElement>(".editor-panel .settings-group")]
    .find((item) => item.querySelector(".settings-group__title")?.textContent === title)!;
  const buttons = (title = "Music") => [...group(title).querySelectorAll<HTMLButtonElement>(".shortcut-record-button")];
  const error = (title = "Music") => group(title).querySelector(".shortcut-control__error")?.textContent;
  const record = async (index: number, key: string, mods: KeyboardEventInit = { ctrlKey: true, altKey: true }, title = "Music") => {
    await act(async () => buttons(title)[index].click());
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key, code: `Key${key.toUpperCase()}`, ...mods, bubbles: true })));
  };
  try {
    await render(true);
    check(lastCall()?.enabled && Object.values(lastCall()!.shortcuts).every((key) => !key), "Music: main startup sends empty default shortcuts without opening Settings");
    await openPage("shortcuts");
    check(buttons().length === 3 && buttons().every((button) => button.textContent === "Not set"), "Music: play/pause, previous and next default to unassigned");
    await record(0, "P");
    check(stored().playPause === "Ctrl+Alt+P" && lastCall()?.shortcuts.playPause === "Ctrl+Alt+P", "Music: recording immediately saves and registers through the main window");
    await record(1, "P");
    check(error()?.includes("Play / pause"), "Music: another music action cannot take the same keys");
    await record(1, "V", { ctrlKey: true, shiftKey: true });
    check(error()?.includes("Expand shortcut"), "Music: clipboard keys are refused");
    await record(0, "P", undefined, "Translation");
    check(error("Translation")?.includes("Play / pause"), "Translation: music keys are refused in the reverse direction");
    await record(0, "P", undefined, "Clipboard & files");
    check(error("Clipboard & files")?.includes("Play / pause"), "Clipboard: music keys are refused in the reverse direction");
    await act(async () => emit("media-shortcut-status", { playPause: "Already registered by another app" }));
    check(error()?.includes("could not be set as a global shortcut"), "Music: native registration failures show the existing translated error style");
    await act(async () => group("Music").querySelector<HTMLButtonElement>(".shortcut-reset-button:not([disabled])")!.click());
    check(stored().playPause === "" && lastCall()?.shortcuts.playPause === "", "Music: clearing releases the keys immediately");
    await render(false);
    check(lastCall()?.enabled === false, "Music: disabling the module releases all keys");
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
}
