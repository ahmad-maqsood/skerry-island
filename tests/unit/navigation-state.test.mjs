import assert from "node:assert/strict";
import test from "node:test";
import { initialNavigationState, navigationReducer } from "../../src/windows/island/navigationState.ts";

const run = (actions, state = initialNavigationState("todo")) => actions.reduce(navigationReducer, state);

test("the island starts collapsed and out, on the page it was last on", () => {
  assert.deepEqual(initialNavigationState("music"), {
    mode: "collapsed", page: "music", tucked: false, held: false, peek: false, peekRetractDelayMs: null, messagePeek: false, automatic: false,
  });
});

test("minimizing tucks with a peek; revealing brings it out and ends the peek", () => {
  const minimized = run([{ type: "minimize" }]);
  assert.deepEqual([minimized.tucked, minimized.peek, minimized.held, minimized.automatic], [true, true, false, false]);
  const out = run([{ type: "reveal" }], minimized);
  assert.deepEqual([out.tucked, out.peek], [false, false]);
});

test("holding tucks until clicked, and ignores everything automatic", () => {
  const held = run([{ type: "hold" }]);
  assert.deepEqual([held.tucked, held.held], [true, true]);
  for (const action of [{ type: "reveal" }, { type: "idleTuck", retractDelayMs: 1500 }, { type: "collapse" }, { type: "peek" },
    { type: "openPageForAlert", page: "todo" }]) {
    assert.equal(navigationReducer(held, action), held, action.type);
  }
});

test("a pop-up slides a held island out, and it goes back to being held", () => {
  const held = run([{ type: "hold" }]);
  const popped = run([{ type: "revealForMessage" }], held);
  assert.deepEqual([popped.tucked, popped.held, popped.messagePeek, popped.peek], [false, true, true, true]);
  const back = run([{ type: "settleMessagePeek" }, { type: "endPeek" }], popped);
  assert.deepEqual([back.tucked, back.held, back.messagePeek], [true, true, false]);
});

test("a click on a held island, or opening a page, releases it", () => {
  const held = run([{ type: "hold" }]);
  const released = run([{ type: "releaseHold" }], held);
  assert.deepEqual([released.tucked, released.held, released.peek, released.automatic], [false, false, false, false]);
  const opened = run([{ type: "openPage", page: "music" }], held);
  assert.deepEqual([opened.mode, opened.page, opened.tucked, opened.held], ["expanded", "music", false, false]);
});

test("softening a hold keeps the island tucked but lets a hover peek it out again", () => {
  const held = run([{ type: "hold" }]);
  const softened = run([{ type: "softenHold" }], held);
  assert.deepEqual([softened.tucked, softened.held, softened.peek, softened.peekRetractDelayMs], [true, false, true, null]);
  // Hovering now works like on a minimized island: it slides out, and it is not held any more.
  const peeked = run([{ type: "peek" }], softened);
  assert.deepEqual([peeked.tucked, peeked.held], [false, false]);
});

test("softening does nothing to an island that is not held and tucked", () => {
  const initial = initialNavigationState("todo");
  assert.equal(navigationReducer(initial, { type: "softenHold" }), initial);
  const minimized = run([{ type: "minimize" }]);
  assert.equal(navigationReducer(minimized, { type: "softenHold" }), minimized);
  // A click released the hold already, so the late timer must not tuck the island again.
  const released = run([{ type: "hold" }, { type: "releaseHold" }]);
  assert.equal(navigationReducer(released, { type: "softenHold" }), released);
});

test("idle tucking marks the tuck as automatic, with a peek only when it slides back", () => {
  const slides = run([{ type: "idleTuck", retractDelayMs: 1500 }]);
  assert.deepEqual([slides.tucked, slides.automatic, slides.peek, slides.peekRetractDelayMs], [true, true, true, 1500]);
  const stays = run([{ type: "idleTuck", retractDelayMs: null }]);
  assert.deepEqual([stays.tucked, stays.automatic, stays.peek, stays.peekRetractDelayMs], [true, true, false, null]);
  assert.equal(run([{ type: "reveal" }], slides).automatic, false);
});

test("collapsing a peeking island keeps the peek, so it slides back once the cursor leaves", () => {
  // Minimized, hovered out, a page opened from it, and the peek resumed (as the island does).
  const peeking = run([{ type: "minimize" }, { type: "peek" }, { type: "openPage", page: "todo" }, { type: "resumePeek" }]);
  assert.deepEqual([peeking.mode, peeking.tucked, peeking.peek], ["expanded", false, true]);
  const collapsed = run([{ type: "collapse" }], peeking);
  assert.deepEqual([collapsed.mode, collapsed.tucked, collapsed.peek], ["collapsed", false, true]);
});

test("a settings preview puts the island in a state and gives the saved one back", () => {
  const automatic = run([{ type: "idleTuck", retractDelayMs: null }]);
  const preview = run([{ type: "restore", snapshot: { mode: "expanded", page: "music", isTucked: false, retractsAfterPeek: false, peekRetractDelayMs: null } }], automatic);
  assert.deepEqual([preview.mode, preview.page, preview.tucked, preview.held, preview.peek, preview.automatic], ["expanded", "music", false, false, false, true]);
  const held = run([{ type: "restore", snapshot: { mode: "collapsed", page: "todo", isTucked: true, retractsAfterPeek: false, isHeld: true, peekRetractDelayMs: null } }]);
  assert.deepEqual([held.tucked, held.held], [true, true]);
});

test("actions that change nothing return the same state, so nothing re-renders", () => {
  const state = initialNavigationState("todo");
  assert.equal(navigationReducer(state, { type: "settleMessagePeek" }), state);
  assert.equal(navigationReducer(state, { type: "setPage", page: "todo" }), state);
  const peeking = run([{ type: "minimize" }]);
  assert.equal(navigationReducer(peeking, { type: "resumePeek" }), peeking);
});
