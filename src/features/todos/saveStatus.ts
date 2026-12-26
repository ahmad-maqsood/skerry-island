// Which of the todo data could not be written, so the notebook can say so instead of losing it quietly.

const failedKeys = new Set<string>();
const listeners = new Set<() => void>();

/** Records the outcome of a write; a later successful write of the same key clears its failure. */
export function reportSave(key: string, saved: boolean) {
  const failedBefore = failedKeys.size > 0;
  if (saved) failedKeys.delete(key);
  else failedKeys.add(key);
  if (failedBefore !== failedKeys.size > 0) listeners.forEach((listener) => listener());
}

export function hasSaveFailure() {
  return failedKeys.size > 0;
}

export function subscribeSaveStatus(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
