import assert from "node:assert/strict";
import test from "node:test";
import { nextLookDelay } from "../../src/features/widgets/lookSchedule.ts";

test("a first look is followed by another soon, and quiet desktops are looked at less often", () => {
  assert.deepEqual([0, 1, 2, 3].map(nextLookDelay), [5000, 10000, 20000, 30000]);
});

test("the wait stops growing at the longest step", () => {
  assert.equal(nextLookDelay(4), 30000);
  assert.equal(nextLookDelay(500), 30000);
});

test("a count that makes no sense gives the shortest wait", () => {
  assert.equal(nextLookDelay(-3), 5000);
  assert.equal(nextLookDelay(Number.NaN), 5000);
  assert.equal(nextLookDelay(Number.POSITIVE_INFINITY), 5000);
});
