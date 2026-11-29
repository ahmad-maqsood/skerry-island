import assert from "node:assert/strict";
import test from "node:test";
import { normalizePillExtras, pillExtrasFor } from "../../src/features/appearance/pillExtras.ts";

const current = { weather: true, cpu: true, todoCount: true, shelfCount: false };

test("choosing the pill switches off the extras that are on", () => {
  const { switches, turnedOff } = pillExtrasFor("notch", "pill", current, []);
  assert.deepEqual(turnedOff, ["weather", "cpu", "todoCount"]);
  assert.ok(Object.values(switches).every((on) => !on));
});

test("leaving the pill brings back only what it switched off, and keeps what the user switched on", () => {
  const onPill = { weather: false, cpu: false, todoCount: false, shelfCount: true };
  const { switches, turnedOff } = pillExtrasFor("pill", "notch", onPill, ["weather", "todoCount"]);
  assert.deepEqual(switches, { weather: true, cpu: false, todoCount: true, shelfCount: true });
  assert.deepEqual(turnedOff, []);
});

test("a damaged record is ignored", () => {
  assert.deepEqual(normalizePillExtras("weather"), []);
  assert.deepEqual(normalizePillExtras(["cpu", "other"]), ["cpu"]);
});

test("switching an extra on or off by hand forgets it, so leaving the pill keeps that choice", async () => {
  const store = new Map();
  globalThis.window = { localStorage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) } };
  const { PILL_TURNED_OFF_KEY, forgetPillExtra } = await import("../../src/lib/pillExtraMemory.ts");
  store.set(PILL_TURNED_OFF_KEY, JSON.stringify(["weather", "cpu", "todoCount"]));
  forgetPillExtra("cpu");
  assert.deepEqual(JSON.parse(store.get(PILL_TURNED_OFF_KEY)), ["weather", "todoCount"]);
  forgetPillExtra("shelfCount");
  assert.deepEqual(JSON.parse(store.get(PILL_TURNED_OFF_KEY)), ["weather", "todoCount"], "an extra that was not remembered changes nothing");
  store.set(PILL_TURNED_OFF_KEY, "not json");
  forgetPillExtra("weather");
  assert.equal(store.get(PILL_TURNED_OFF_KEY), "not json", "a damaged record is left alone");
  delete globalThis.window;
});
