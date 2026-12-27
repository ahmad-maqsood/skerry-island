import { listenTodoFileChanged, unwatchTodoMarkdown, watchTodoMarkdown } from "./api";
import type { TodoPollGate } from "./todoPollGate";

/** How long to wait before trying again, e.g. for a folder that the first save has yet to create. */
const RETRY_MS = 15_000;

/** Watches one day's file for the gate. Until a watch succeeds, every tick reads as before. */
export function watchTodoFile(directory: string, date: string, gate: TodoPollGate) {
  let disposed = false;
  let watchId: number | null = null;
  let retry: number | undefined;
  let unlisten: (() => void) | undefined;
  const unwatch = (id: number) => void unwatchTodoMarkdown(id).catch(() => {});
  gate.setWatching(false);

  async function start() {
    try {
      unlisten ??= await listenTodoFileChanged((id) => {
        if (id === watchId) gate.request();
      });
      if (disposed) return unlisten();
      const id = await watchTodoMarkdown(directory, date);
      if (disposed) return unwatch(id);
      // Anything but an id means there is no watcher to rely on.
      if (typeof id !== "number") return;
      watchId = id;
      gate.setWatching(true);
    } catch {
      if (!disposed) retry = window.setTimeout(() => void start(), RETRY_MS);
    }
  }
  void start();

  return () => {
    disposed = true;
    window.clearTimeout(retry);
    unlisten?.();
    if (watchId !== null) unwatch(watchId);
  };
}
