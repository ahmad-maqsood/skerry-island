import assert from "node:assert/strict";
import test from "node:test";
import { normalizePillExtras, pillExtrasFor } from "../../src/features/appearance/pillExtras.ts";

const current = { weather: true, cpu: true, todoCount: true, shelfCount: false, title: false };

test("choosing the pill switches off the extras that are on", () => {
  const { switches, turnedOff } = pillExtrasFor("notch", "pill", current, []);
  assert.deepEqual(turnedOff, ["weather", "cpu", "todoCount"]);
  assert.ok(Object.values(switches).every((on) => !on));
});

test("leaving the pill brings back only what it switched off, and keeps what the user switched on", () => {
  const onPill = { weather: false, cpu: false, todoCount: false, shelfCount: true, title: false };
  const { switches, turnedOff } = pillExtrasFor("pill", "notch", onPill, ["weather", "todoCount"]);
  assert.deepEqual(switches, { weather: true, cpu: false, todoCount: true, shelfCount: true, title: false });
  assert.deepEqual(turnedOff, []);
});

test("a damaged record is ignored", () => {
  assert.deepEqual(normalizePillExtras("weather"), []);
  assert.deepEqual(normalizePillExtras(["cpu", "other"]), ["cpu"]);
});
