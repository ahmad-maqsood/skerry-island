import assert from "node:assert/strict";
import test from "node:test";
import { MEDIA_EVENTS_FRESH_MS, readsMediaStateOnTick } from "../../src/features/media/statePollPace.ts";

const reads = (playing, lastEventAt, now = 100_000) =>
  [1, 2, 3, 4].filter((tick) => readsMediaStateOnTick(tick, playing, lastEventAt, now));

test("a player that raises no events is still read on every tick while it plays", () => {
  assert.deepEqual(reads(true, 0), [1, 2, 3, 4]);
  assert.deepEqual(reads(true, 100_000 - MEDIA_EVENTS_FRESH_MS), [1, 2, 3, 4]);
});

test("with events arriving, or nothing playing, only every fourth tick reads", () => {
  assert.deepEqual(reads(true, 99_000), [4]);
  assert.deepEqual(reads(false, 0), [4]);
});
