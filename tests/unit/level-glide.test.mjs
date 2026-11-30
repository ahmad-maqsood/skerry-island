import assert from "node:assert/strict";
import test from "node:test";
import { clampLevel, glideLevel, LEVEL_GLIDE_SNAP } from "../../src/features/messages/levelGlide.ts";

test("a level is kept to 0..100 and an unreadable one counts as 0", () => {
  assert.equal(clampLevel(150), 100);
  assert.equal(clampLevel(-4), 0);
  assert.equal(clampLevel(42), 42);
  assert.equal(clampLevel(undefined), 0);
  assert.equal(clampLevel(Number.NaN), 0);
});

const still = (level) => ({ level, velocity: 0 });

test("the bar moves towards the target without overshooting it, up and down", () => {
  for (const [start, target] of [[10, 60], [80, 20]]) {
    let motion = still(start);
    for (let i = 0; i < 200; i += 1) {
      const next = glideLevel(motion, target, 16);
      assert.ok(Math.abs(next.level - target) <= Math.abs(motion.level - target), "never further from, or past, the target");
      motion = next;
    }
    assert.deepEqual(motion, still(target));
  }
});

test("the bar keeps its speed while the target moves on", () => {
  let motion = still(100);
  let target = 100;
  const speeds = [];
  for (let frame = 1; frame <= 60; frame += 1) {
    if (frame % 3 === 0) target -= 4;
    motion = glideLevel(motion, target, 16);
    if (frame > 20) speeds.push(-motion.velocity);
  }
  assert.ok(Math.min(...speeds) > 0.5 * Math.max(...speeds), "no stop between two readings");
});

test("the glide does not depend on the frame rate", () => {
  const oneFrame = glideLevel(still(0), 100, 32);
  const twoFrames = glideLevel(glideLevel(still(0), 100, 16), 100, 16);
  assert.ok(Math.abs(oneFrame.level - twoFrames.level) < 1e-9);
  assert.ok(Math.abs(oneFrame.velocity - twoFrames.velocity) < 1e-9);
});

test("no time passing, or a target within the snap distance, behaves", () => {
  assert.deepEqual(glideLevel(still(30), 90, 0), still(30));
  assert.deepEqual(glideLevel(still(30), 90, -5), still(30));
  assert.deepEqual(glideLevel(still(50), 50 + LEVEL_GLIDE_SNAP / 2, 16), still(50 + LEVEL_GLIDE_SNAP / 2));
});
