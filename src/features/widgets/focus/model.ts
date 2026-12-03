/** The focus timer's pure rules: a focus round, then a break, repeating. No clock, storage or React here. */
export type FocusPhase = "focus" | "break";

export type FocusTimer = {
  phase: FocusPhase;
  running: boolean;
  /** When the running round ends, in ms since the epoch; null while it is not running. */
  endsAt: number | null;
  /** What is left while it is not running (the whole round before it starts). */
  remainingMs: number;
  /** Focus rounds finished since the timer was last reset. */
  rounds: number;
};

export const PHASE_MS: Readonly<Record<FocusPhase, number>> = { focus: 25 * 60_000, break: 5 * 60_000 };
const MAX_ROUNDS = 999;

export const freshTimer = (phase: FocusPhase = "focus", rounds = 0): FocusTimer => ({
  phase,
  running: false,
  endsAt: null,
  remainingMs: PHASE_MS[phase],
  rounds,
});

/** Reads what was saved; anything damaged becomes a fresh timer. */
export function normalizeFocusTimer(value: unknown): FocusTimer {
  if (!value || typeof value !== "object" || Array.isArray(value)) return freshTimer();
  const saved = value as Record<string, unknown>;
  const phase: FocusPhase = saved.phase === "break" ? "break" : "focus";
  const rounds = typeof saved.rounds === "number" && Number.isInteger(saved.rounds) && saved.rounds >= 0
    ? Math.min(saved.rounds, MAX_ROUNDS) : 0;
  const total = PHASE_MS[phase];
  if (saved.running === true && typeof saved.endsAt === "number" && Number.isSafeInteger(saved.endsAt) && saved.endsAt > 0) {
    return { phase, running: true, endsAt: saved.endsAt, remainingMs: total, rounds };
  }
  const left = saved.remainingMs;
  const remainingMs = typeof left === "number" && Number.isFinite(left) && left > 0 && left <= total ? Math.round(left) : total;
  return { phase, running: false, endsAt: null, remainingMs, rounds };
}

export function remainingAt(timer: FocusTimer, now: number): number {
  if (!timer.running || timer.endsAt === null) return timer.remainingMs;
  return Math.max(0, Math.min(timer.endsAt - now, PHASE_MS[timer.phase]));
}

/** Starts or resumes a stopped timer, and pauses a running one. */
export function toggleRunning(timer: FocusTimer, now: number): FocusTimer {
  if (timer.running) return { ...timer, running: false, endsAt: null, remainingMs: Math.max(1, remainingAt(timer, now)) };
  return { ...timer, running: true, endsAt: now + timer.remainingMs };
}

/** Moves to the other phase, stopped; a finished focus round is counted. */
export function nextPhase(timer: FocusTimer, finished: boolean): FocusTimer {
  if (timer.phase === "focus") return freshTimer("break", finished ? Math.min(timer.rounds + 1, MAX_ROUNDS) : timer.rounds);
  return freshTimer("focus", timer.rounds);
}

/**
 * Settles a running timer whose round is over. The next phase waits to be started, so a widget
 * that was closed for hours never runs round after round on its own.
 */
export function settle(timer: FocusTimer, now: number): FocusTimer {
  return timer.running && remainingAt(timer, now) <= 0 ? nextPhase(timer, true) : timer;
}

export const sameTimer = (a: FocusTimer, b: FocusTimer) =>
  a.phase === b.phase && a.running === b.running && a.endsAt === b.endsAt && a.remainingMs === b.remainingMs && a.rounds === b.rounds;

/** A round that ran out later than this ago is not announced: the computer was asleep or the widget was closed. */
export const ANNOUNCE_WITHIN_MS = 5000;

/** Whether `next` is `before` settled by a round running out just now, which is worth a sound. */
export function roundJustEnded(before: FocusTimer, next: FocusTimer, now: number): boolean {
  return before.running && !next.running && before.endsAt !== null && now - before.endsAt <= ANNOUNCE_WITHIN_MS;
}

/** Back to the start of the current phase. */
export const resetPhase = (timer: FocusTimer): FocusTimer => freshTimer(timer.phase, timer.rounds);

/** m:ss, rounding up so the last second still shows 0:01. */
export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How much of the round is done, 0 to 1. */
export function progressOf(timer: FocusTimer, now: number): number {
  const total = PHASE_MS[timer.phase];
  return Math.min(1, Math.max(0, 1 - remainingAt(timer, now) / total));
}
