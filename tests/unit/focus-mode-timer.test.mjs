import assert from "node:assert/strict";
import test from "node:test";
import { atDeadline } from "../../src/lib/deadline.ts";

test("a deadline fires once the clock has passed it, however late the check comes", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"] });
  let calls = 0;
  atDeadline(Date.now() + 3000, () => calls++);
  t.mock.timers.tick(2000);
  assert.equal(calls, 0);
  t.mock.timers.tick(1000);
  t.mock.timers.tick(5000);
  assert.equal(calls, 1);
});

test("a cancelled deadline never fires", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"] });
  let calls = 0;
  atDeadline(Date.now() + 1000, () => calls++)();
  t.mock.timers.tick(5000);
  assert.equal(calls, 0);
});
