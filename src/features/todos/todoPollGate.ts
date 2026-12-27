/** A watched file is still read this often: network and cloud folders may not report changes. */
export const TODO_BACKUP_POLL_MS = 15_000;

/**
 * Decides which sync ticks touch the disk. Without a file watcher every tick does. With one, a tick
 * reads only after a change (in the file or the island), while a sync is unfinished, or as a backup.
 */
export function createTodoPollGate(now: () => number) {
  let watching = false;
  let wanted = true;
  let last = 0;
  return {
    setWatching(value: boolean) {
      watching = value;
      wanted = true;
    },
    request() {
      wanted = true;
    },
    due: () => !watching || wanted || now() - last >= TODO_BACKUP_POLL_MS,
    started() {
      wanted = false;
      last = now();
    },
    finished(result: { deferred?: boolean; blocked?: boolean }) {
      if (result.deferred || result.blocked) wanted = true;
    },
  };
}

export type TodoPollGate = ReturnType<typeof createTodoPollGate>;
