import assert from "node:assert/strict";
import { test } from "node:test";
import { hugTitleWidth, IDLE_COLLAPSED_ISLAND_WIDTH } from "../../src/windows/island/layout.ts";

test("a short task title does not stretch the island to the full text width", () => {
  const width = hugTitleWidth(472, 340, 64, "f", 0);
  assert.ok(width < 340 && width >= IDLE_COLLAPSED_ISLAND_WIDTH, String(width));
});

test("a long title keeps the width it had", () => {
  assert.equal(hugTitleWidth(472, 340, 64, "Write the whole quarterly report and send it", 0), 472);
});

test("an unmeasured bar keeps the width it had, and a hugged one never goes under the minimum", () => {
  assert.equal(hugTitleWidth(472, 0, 64, "f", 0), 472);
  assert.equal(hugTitleWidth(472, 90, 64, "f", 0), IDLE_COLLAPSED_ISLAND_WIDTH);
});
