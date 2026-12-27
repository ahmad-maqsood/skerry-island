import assert from "node:assert/strict";
import test from "node:test";
import { msToNextTodoSecond, remainingTodoSeconds } from "../../src/features/todos/timer.ts";

test("the countdown wakes exactly when the shown second changes", () => {
  for (const now of [0, 1, 250, 999, 1000, 3500]) {
    const wait = msToNextTodoSecond(10_000, now);
    assert.equal(remainingTodoSeconds(10_000, now + wait - 1), remainingTodoSeconds(10_000, now));
    assert.equal(remainingTodoSeconds(10_000, now + wait), remainingTodoSeconds(10_000, now) - 1);
  }
});
