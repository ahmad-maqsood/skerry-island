import assert from "node:assert/strict";
import test from "node:test";
import {
  formatClock,
  freshTimer,
  nextPhase,
  normalizeFocusTimer,
  applyLengths,
  DEFAULT_LENGTHS,
  normalizeLengths,
  progressOf,
  remainingAt,
  resetPhase,
  roundJustEnded,
  sameTimer,
  settle,
  toggleRunning,
} from "../../src/features/widgets/focus/model.ts";

const FOCUS_MS = DEFAULT_LENGTHS.focus * 60_000;
const BREAK_MS = DEFAULT_LENGTHS.break * 60_000;

test("damaged saved data reads as a fresh focus round", () => {
  for (const damaged of [undefined, null, "x", 5, [], { phase: 7, running: "yes", rounds: -2 }]) {
    assert.deepEqual(normalizeFocusTimer(damaged), freshTimer());
  }
});

test("a saved timer keeps its phase, rounds and time left within the round", () => {
  const paused = normalizeFocusTimer({ phase: "break", running: false, remainingMs: 90_000, rounds: 3 });
  assert.deepEqual(paused, { phase: "break", running: false, endsAt: null, totalMs: BREAK_MS, remainingMs: 90_000, rounds: 3 });
  assert.equal(normalizeFocusTimer({ phase: "break", remainingMs: BREAK_MS + 1 }).remainingMs, BREAK_MS);
  assert.equal(normalizeFocusTimer({ running: true, endsAt: 5000 }).running, true);
  assert.equal(normalizeFocusTimer({ running: true, endsAt: "soon" }).running, false);
});

test("starting counts down from the end time, and pausing keeps what is left", () => {
  const running = toggleRunning(freshTimer(), 1000);
  assert.equal(running.endsAt, 1000 + FOCUS_MS);
  assert.equal(remainingAt(running, 61_000), FOCUS_MS - 60_000);
  const paused = toggleRunning(running, 61_000);
  assert.equal(paused.running, false);
  assert.equal(paused.remainingMs, FOCUS_MS - 60_000);
  assert.equal(toggleRunning(paused, 500_000).endsAt, 500_000 + paused.remainingMs);
});

test("a finished focus round is counted and the break waits to be started", () => {
  const running = toggleRunning(freshTimer(), 0);
  assert.equal(settle(running, FOCUS_MS - 1), running);
  const done = settle(running, FOCUS_MS + 3_600_000);
  assert.deepEqual(done, freshTimer("break", 1));
  assert.deepEqual(settle(toggleRunning(done, 0), BREAK_MS), freshTimer("focus", 1));
});

test("skipping does not count a round, and reset keeps the phase and rounds", () => {
  assert.deepEqual(nextPhase(freshTimer("focus", 2), false), freshTimer("break", 2));
  assert.deepEqual(resetPhase(toggleRunning(freshTimer("break", 4), 0)), freshTimer("break", 4));
});

test("the clock rounds up and the ring fills as time passes", () => {
  assert.equal(formatClock(FOCUS_MS), "25:00");
  assert.equal(formatClock(1), "0:01");
  assert.equal(formatClock(-5), "0:00");
  assert.equal(progressOf(freshTimer(), 0), 0);
  assert.equal(progressOf(toggleRunning(freshTimer(), 0), FOCUS_MS / 2), 0.5);
});

test("two timers are the same only when every field matches", () => {
  const timer = toggleRunning(freshTimer(), 1000);
  assert.equal(sameTimer(timer, { ...timer }), true);
  assert.equal(sameTimer(timer, { ...timer, rounds: 1 }), false);
  assert.equal(sameTimer(timer, toggleRunning(timer, 2000)), false);
});

test("a round is announced only when it ran out just now", () => {
  const running = toggleRunning(freshTimer(), 0);
  const ended = settle(running, FOCUS_MS);
  assert.equal(roundJustEnded(running, ended, FOCUS_MS + 1000), true);
  assert.equal(roundJustEnded(running, ended, FOCUS_MS + 60_000), false);
  assert.equal(roundJustEnded(running, running, FOCUS_MS - 1), false);
  assert.equal(roundJustEnded(freshTimer(), freshTimer("break"), FOCUS_MS), false);
});

test("saved lengths are clamped, and damaged ones are the defaults", () => {
  assert.deepEqual(normalizeLengths(undefined), DEFAULT_LENGTHS);
  assert.deepEqual(normalizeLengths({ focus: 999, break: 0 }), { focus: 180, break: 1 });
  assert.deepEqual(normalizeLengths({ focus: "50", break: 10.4 }), { focus: 25, break: 10 });
});

test("an edited length restarts a stopped round, and a running one keeps its own", () => {
  const lengths = { focus: 50, break: 10 };
  assert.deepEqual(applyLengths(freshTimer("focus", 2), lengths), freshTimer("focus", 2, lengths));
  const running = toggleRunning(freshTimer(), 0);
  assert.equal(applyLengths(running, lengths), running);
  assert.deepEqual(settle(running, FOCUS_MS, lengths), freshTimer("break", 1, lengths));
  const paused = toggleRunning(running, 60_000);
  assert.equal(applyLengths(paused, { focus: 25, break: 10 }), paused);
});
