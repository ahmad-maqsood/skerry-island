import assert from "node:assert/strict";
import test from "node:test";
import { rematchPin } from "../../src/features/media/pinMatch.ts";

const fx = "308046B0AF4A39CB";
const tab = (n, title) => ({ id: fx, key: n === 1 ? fx : `${fx}#${n}`, title });
const pin = (n, title) => ({ id: fx, key: n === 1 ? fx : `${fx}#${n}`, title });

test("no pick stays none; a pick that is where it was stays", () => {
  assert.equal(rematchPin(null, [tab(1, "A")]), null);
  assert.deepEqual(rematchPin(pin(2, "B"), [tab(1, "A"), tab(2, "B")]), pin(2, "B"));
});

test("when an earlier tab closes the pick follows its song to the new key", () => {
  assert.deepEqual(rematchPin(pin(2, "B"), [tab(1, "B")]), pin(1, "B"), "the second tab is now the first");
  assert.deepEqual(rematchPin(pin(3, "C"), [tab(1, "A"), tab(2, "C")]), pin(2, "C"), "the last key is gone and its song is on the second tab");
  assert.deepEqual(rematchPin(pin(2, "B"), [tab(1, "B"), tab(2, "A")]), pin(1, "B"), "the key exists for another tab, whose song is not the pick's");
});

test("a tab that went on to its next song keeps the pick", () => {
  assert.deepEqual(rematchPin(pin(2, "B"), [tab(1, "A"), tab(2, "B2")]), pin(2, "B2"));
});

test("a pick whose tab is gone and unmatched is left for the forgetting delay", () => {
  assert.deepEqual(rematchPin(pin(2, "B"), [tab(1, "A")]), pin(2, "B"));
  assert.deepEqual(rematchPin(pin(2, null), [tab(1, "A")]), pin(2, null), "without a title there is nothing to match");
});

test("a pick learns a title once its app has several sessions", () => {
  assert.deepEqual(rematchPin(pin(1, null), [tab(1, "A"), tab(2, "B")]), pin(1, "A"));
});
