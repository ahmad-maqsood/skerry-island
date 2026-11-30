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

test("the bar moves towards the target without overshooting it", () => {
  let level = 10;
  for (let i = 0; i < 200; i += 1) {
    const next = glideLevel(level, 60, 16);
    assert.ok(next >= level && next <= 60, "monotonic and never past the target");
    level = next;
  }
  assert.equal(level, 60);
  assert.equal(glideLevel(80, 20, 16) < 80, true, "and downwards too");
});

test("the glide does not depend on the frame rate", () => {
  const oneFrame = glideLevel(0, 100, 32);
  const twoFrames = glideLevel(glideLevel(0, 100, 16), 100, 16);
  assert.ok(Math.abs(oneFrame - twoFrames) < 1e-9);
});

test("no time passing, or a target within the snap distance, behaves", () => {
  assert.equal(glideLevel(30, 90, 0), 30);
  assert.equal(glideLevel(30, 90, -5), 30);
  assert.equal(glideLevel(50, 50 + LEVEL_GLIDE_SNAP / 2, 16), 50 + LEVEL_GLIDE_SNAP / 2);
});
