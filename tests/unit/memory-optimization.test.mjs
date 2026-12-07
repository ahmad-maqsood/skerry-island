import test from "node:test";
import assert from "node:assert/strict";
import { floorPetsAllowed, normalizeMemoryOptimization } from "../../src/features/memory-optimization/model.ts";

test("memory optimization is off unless it was stored as true", () => {
  for (const value of [undefined, null, false, "true", 1, 0, [], {}, "bad"]) {
    assert.equal(normalizeMemoryOptimization(value), false);
  }
  assert.equal(normalizeMemoryOptimization(true), true);
});

test("memory optimization hides the floor pets and leaves them alone otherwise", () => {
  assert.equal(floorPetsAllowed(true), false);
  assert.equal(floorPetsAllowed(false), true);
});
