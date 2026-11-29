import assert from "node:assert/strict";
import test from "node:test";
import { idlePillSlots, isIdlePill } from "../../src/windows/island/pillIdle.ts";

const quiet = { pill: true, autoWidth: true, songPlaying: false, hasPreview: false, hasTimer: false, collapsedItem: null, taskTitle: null };

test("the pill is idle until something happens", () => {
  assert.equal(isIdlePill(quiet), true);
  assert.equal(isIdlePill({ ...quiet, collapsedItem: "todo" }), true, "a todo count is not something happening");
  for (const busy of [{ songPlaying: true }, { hasPreview: true }, { hasTimer: true }, { collapsedItem: "todo", taskTitle: "Write report" }]) {
    assert.equal(isIdlePill({ ...quiet, ...busy }), false, JSON.stringify(busy));
  }
});

test("the notch and a manual width never shrink", () => {
  assert.equal(isIdlePill({ ...quiet, pill: false }), false);
  assert.equal(isIdlePill({ ...quiet, autoWidth: false }), false);
});

test("the idle pill keeps the time and the light, and only the cat when it walks", () => {
  const layout = ["pulse", "text", "shelf", "music", "clock", "weather", "system"];
  assert.deepEqual(idlePillSlots(layout, false), ["pulse", "text", "clock"]);
  assert.deepEqual(idlePillSlots(layout, true), ["text", "clock"]);
  assert.deepEqual(idlePillSlots(["pulse", "text"], true), ["pulse", "text"], "with no place for the cat the light stays");
});
