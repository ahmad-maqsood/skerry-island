/** The focus timer's pure rules: a focus round, then a break, repeating. No clock, storage or React here. */
export type FocusPhase = "focus" | "break";

export type FocusTimer = {
  phase: FocusPhase;
  running: boolean;
  /** When the running round ends, in ms since the epoch; null while it is not running. */
  endsAt: number | null;
  /** The length of this round. A running one keeps it when the lengths are edited. */
  totalMs: number;
  /** What is left while it is not running (the whole round before it starts). */
  remainingMs: number;
  /** Focus rounds finished since the timer was last reset. */
  rounds: number;
};

/** The length of each phase, in whole minutes. */
export type FocusLengths = Readonly<Record<FocusPhase, number>>;

export const DEFAULT_LENGTHS: FocusLengths = { focus: 25, break: 5 };
export const LENGTH_LIMITS = { focus: { min: 1, max: 180 }, break: { min: 1, max: 60 } } as const;
export const LENGTH_PRESETS: readonly FocusLengths[] = [DEFAULT_LENGTHS, { focus: 50, break: 10 }, { focus: 90, break: 20 }];

const clampLength = (value: unknown, phase: FocusPhase) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(LENGTH_LIMITS[phase].max, Math.max(LENGTH_LIMITS[phase].min, Math.round(value)))
    : DEFAULT_LENGTHS[phase];

/** Reads saved lengths; a missing or damaged one is the default, one out of range is clamped. */
export function normalizeLengths(value: unknown): FocusLengths {
  const saved = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return { focus: clampLength(saved.focus, "focus"), break: clampLength(saved.break, "break") };
}

const phaseMs = (phase: FocusPhase, lengths: FocusLengths) => lengths[phase] * 60_000;
const MAX_ROUNDS = 999;

export const freshTimer = (phase: FocusPhase = "focus", rounds = 0, lengths = DEFAULT_LENGTHS): FocusTimer => ({
  phase,
  running: false,
  endsAt: null,
  totalMs: phaseMs(phase, lengths),
  remainingMs: phaseMs(phase, lengths),
  rounds,
});

/** Reads what was saved; anything damaged becomes a fresh timer. */
export function normalizeFocusTimer(value: unknown, lengths = DEFAULT_LENGTHS): FocusTimer {
  if (!value || typeof value !== "object" || Array.isArray(value)) return freshTimer("focus", 0, lengths);
  const saved = value as Record<string, unknown>;
  const phase: FocusPhase = saved.phase === "break" ? "break" : "focus";
  const rounds = typeof saved.rounds === "number" && Number.isInteger(saved.rounds) && saved.rounds >= 0
    ? Math.min(saved.rounds, MAX_ROUNDS) : 0;
  // Saved before lengths could be edited: the round had the default length.
  const savedTotal = saved.totalMs;
  const total = typeof savedTotal === "number" && Number.isInteger(savedTotal) && savedTotal > 0
    && savedTotal <= LENGTH_LIMITS[phase].max * 60_000 ? savedTotal : phaseMs(phase, DEFAULT_LENGTHS);
  if (saved.running === true && typeof saved.endsAt === "number" && Number.isSafeInteger(saved.endsAt) && saved.endsAt > 0) {
    return { phase, running: true, endsAt: saved.endsAt, totalMs: total, remainingMs: total, rounds };
  }
  const left = saved.remainingMs;
  const remainingMs = typeof left === "number" && Number.isFinite(left) && left > 0 && left <= total ? Math.round(left) : total;
  return { phase, running: false, endsAt: null, totalMs: total, remainingMs, rounds };
}

/** A stopped round whose length was edited starts over at the new one; a running round finishes as it began. */
export function applyLengths(timer: FocusTimer, lengths: FocusLengths): FocusTimer {
  return timer.running || timer.totalMs === phaseMs(timer.phase, lengths) ? timer : freshTimer(timer.phase, timer.rounds, lengths);
}

export function remainingAt(timer: FocusTimer, now: number): number {
  if (!timer.running || timer.endsAt === null) return timer.remainingMs;
  return Math.max(0, Math.min(timer.endsAt - now, timer.totalMs));
}

/** Starts or resumes a stopped timer, and pauses a running one. */
export function toggleRunning(timer: FocusTimer, now: number): FocusTimer {
  if (timer.running) return { ...timer, running: false, endsAt: null, remainingMs: Math.max(1, remainingAt(timer, now)) };
  return { ...timer, running: true, endsAt: now + timer.remainingMs };
}

/** Moves to the other phase, stopped; a finished focus round is counted. */
export function nextPhase(timer: FocusTimer, finished: boolean, lengths = DEFAULT_LENGTHS): FocusTimer {
  if (timer.phase === "focus") return freshTimer("break", finished ? Math.min(timer.rounds + 1, MAX_ROUNDS) : timer.rounds, lengths);
  return freshTimer("focus", timer.rounds, lengths);
}

/**
 * Settles a running timer whose round is over. The next phase waits to be started, so a widget
 * that was closed for hours never runs round after round on its own.
 */
export function settle(timer: FocusTimer, now: number, lengths = DEFAULT_LENGTHS): FocusTimer {
  return timer.running && remainingAt(timer, now) <= 0 ? nextPhase(timer, true, lengths) : timer;
}

export const sameTimer = (a: FocusTimer, b: FocusTimer) =>
  a.phase === b.phase && a.running === b.running && a.endsAt === b.endsAt && a.totalMs === b.totalMs && a.remainingMs === b.remainingMs && a.rounds === b.rounds;

/** A round that ran out later than this ago is not announced: the computer was asleep or the widget was closed. */
export const ANNOUNCE_WITHIN_MS = 5000;

/** Whether `next` is `before` settled by a round running out just now, which is worth a sound. */
export function roundJustEnded(before: FocusTimer, next: FocusTimer, now: number): boolean {
  return before.running && !next.running && before.endsAt !== null && now - before.endsAt <= ANNOUNCE_WITHIN_MS;
}

/** Back to the start of the current phase. */
export const resetPhase = (timer: FocusTimer, lengths = DEFAULT_LENGTHS): FocusTimer => freshTimer(timer.phase, timer.rounds, lengths);

/** m:ss, rounding up so the last second still shows 0:01. */
export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How much of the round is done, 0 to 1. */
export function progressOf(timer: FocusTimer, now: number): number {
  return Math.min(1, Math.max(0, 1 - remainingAt(timer, now) / timer.totalMs));
}
