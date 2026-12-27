/**
 * Calls `done` once the clock passes `until`. It checks the clock every second rather than setting one
 * long timeout, which would run late by however long the PC had slept. Returns a cancel function.
 */
export function atDeadline(until: number, done: () => void): () => void {
  const timer = setInterval(() => {
    if (Date.now() < until) return;
    clearInterval(timer);
    done();
  }, 1000);
  return () => clearInterval(timer);
}
