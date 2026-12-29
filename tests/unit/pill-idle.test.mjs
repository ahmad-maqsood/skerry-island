import assert from "node:assert/strict";
import test from "node:test";
import { idlePillSlots, isIdlePill, MIN_PETLESS_WIDTH, withPetlessMinimum } from "../../src/windows/island/pillIdle.ts";

const quiet = { pill: true, autoWidth: true, songPlaying: false, hasPreview: false, hasTimer: false, collapsedItem: null, taskTitle: null };

test("the pill is idle until something happens", () => {
  assert.equal(isIdlePill(quiet), true);
  assert.equal(isIdlePill({ ...quiet, collapsedItem: "todo" }), true, "nothing to show for the todos");
  for (const busy of [{ songPlaying: true }, { hasPreview: true }, { hasTimer: true }, { collapsedItem: "todo", taskTitle: "Write report" },
    { collapsedItem: "todo", todoCountShown: true }]) {
    assert.equal(isIdlePill({ ...quiet, ...busy }), false, JSON.stringify(busy));
  }
});

test("the notch and a manual width never shrink", () => {
  assert.equal(isIdlePill({ ...quiet, pill: false }), false);
  assert.equal(isIdlePill({ ...quiet, autoWidth: false }), false);
});

test("the idle pill keeps everything switched on, but no light beside the cat", () => {
  const layout = ["pulse", "text", "shelf", "music", "clock", "weather", "system"];
  assert.deepEqual(idlePillSlots(layout, false), layout);
  assert.deepEqual(idlePillSlots(layout, true), layout.slice(1));
  assert.deepEqual(idlePillSlots(["pulse", "text"], true), ["pulse", "text"], "with no place for the cat the light stays");
});

test("without a pet the automatic width has a floor; a manual width is left alone", () => {
  assert.equal(withPetlessMinimum(124, false, true), MIN_PETLESS_WIDTH);
  assert.equal(withPetlessMinimum(340, false, true), 340);
  assert.equal(withPetlessMinimum(124, true, true), 124);
  assert.equal(withPetlessMinimum(124, false, false), 124);
});
