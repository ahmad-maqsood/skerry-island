import assert from "node:assert/strict";
import test from "node:test";
import {
  formatClock,
  freshTimer,
  nextPhase,
  normalizeFocusTimer,
  PHASE_MS,
  progressOf,
  remainingAt,
  resetPhase,
  roundJustEnded,
  sameTimer,
  settle,
  toggleRunning,
} from "../../src/features/widgets/focus/model.ts";

test("damaged saved data reads as a fresh focus round", () => {
  for (const damaged of [undefined, null, "x", 5, [], { phase: 7, running: "yes", rounds: -2 }]) {
    assert.deepEqual(normalizeFocusTimer(damaged), freshTimer());
  }
});

test("a saved timer keeps its phase, rounds and time left within the round", () => {
  const paused = normalizeFocusTimer({ phase: "break", running: false, remainingMs: 90_000, rounds: 3 });
  assert.deepEqual(paused, { phase: "break", running: false, endsAt: null, remainingMs: 90_000, rounds: 3 });
  assert.equal(normalizeFocusTimer({ phase: "break", remainingMs: PHASE_MS.break + 1 }).remainingMs, PHASE_MS.break);
  assert.equal(normalizeFocusTimer({ running: true, endsAt: 5000 }).running, true);
  assert.equal(normalizeFocusTimer({ running: true, endsAt: "soon" }).running, false);
});

test("starting counts down from the end time, and pausing keeps what is left", () => {
  const running = toggleRunning(freshTimer(), 1000);
  assert.equal(running.endsAt, 1000 + PHASE_MS.focus);
  assert.equal(remainingAt(running, 61_000), PHASE_MS.focus - 60_000);
  const paused = toggleRunning(running, 61_000);
  assert.equal(paused.running, false);
  assert.equal(paused.remainingMs, PHASE_MS.focus - 60_000);
  assert.equal(toggleRunning(paused, 500_000).endsAt, 500_000 + paused.remainingMs);
});

test("a finished focus round is counted and the break waits to be started", () => {
  const running = toggleRunning(freshTimer(), 0);
  assert.equal(settle(running, PHASE_MS.focus - 1), running);
  const done = settle(running, PHASE_MS.focus + 3_600_000);
  assert.deepEqual(done, freshTimer("break", 1));
  assert.deepEqual(settle(toggleRunning(done, 0), PHASE_MS.break), freshTimer("focus", 1));
});

test("skipping does not count a round, and reset keeps the phase and rounds", () => {
  assert.deepEqual(nextPhase(freshTimer("focus", 2), false), freshTimer("break", 2));
  assert.deepEqual(resetPhase(toggleRunning(freshTimer("break", 4), 0)), freshTimer("break", 4));
});

test("the clock rounds up and the ring fills as time passes", () => {
  assert.equal(formatClock(PHASE_MS.focus), "25:00");
  assert.equal(formatClock(1), "0:01");
  assert.equal(formatClock(-5), "0:00");
  assert.equal(progressOf(freshTimer(), 0), 0);
  assert.equal(progressOf(toggleRunning(freshTimer(), 0), PHASE_MS.focus / 2), 0.5);
});

test("two timers are the same only when every field matches", () => {
  const timer = toggleRunning(freshTimer(), 1000);
  assert.equal(sameTimer(timer, { ...timer }), true);
  assert.equal(sameTimer(timer, { ...timer, rounds: 1 }), false);
  assert.equal(sameTimer(timer, toggleRunning(timer, 2000)), false);
});

test("a round is announced only when it ran out just now", () => {
  const running = toggleRunning(freshTimer(), 0);
  const ended = settle(running, PHASE_MS.focus);
  assert.equal(roundJustEnded(running, ended, PHASE_MS.focus + 1000), true);
  assert.equal(roundJustEnded(running, ended, PHASE_MS.focus + 60_000), false);
  assert.equal(roundJustEnded(running, running, PHASE_MS.focus - 1), false);
  assert.equal(roundJustEnded(freshTimer(), freshTimer("break"), PHASE_MS.focus), false);
});
