import assert from "node:assert/strict";
import test from "node:test";
import { hasGlyph, layoutWord } from "../../src/features/widgets/clock/glyphs.ts";
import { clockLines, msUntilNextMinute } from "../../src/features/widgets/clock/text.ts";
import { customInk, FALLBACK_INK, pickInk, savedInk, settleInk } from "../../src/features/widgets/clock/ink.ts";
import { DEFAULT_CLOCK_COLOR, normalizeClockColor } from "../../src/features/widgets/clock/storage.ts";

const names = {
  weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

test("the three lines read like the widget: capital weekday, day month, year and 12-hour time", () => {
  assert.deepEqual(clockLines(new Date(2026, 10, 19, 23, 27, 5), names), {
    weekday: "THURSDAY",
    date: "19 NOVEMBER, 2026.",
    time: "11:27 PM",
  });
  assert.equal(clockLines(new Date(2026, 0, 4, 7, 5), names).time, "07:05 AM");
  assert.equal(clockLines(new Date(2026, 0, 4, 0, 5), names).time, "12:05 AM");
  assert.equal(clockLines(new Date(2026, 0, 4, 12, 0), names).time, "12:00 PM");
  assert.equal(clockLines(new Date(2026, 0, 4, 7, 5), names).weekday, "SUNDAY");
});

test("the clock ticks again just after the minute changes", () => {
  assert.equal(msUntilNextMinute(new Date(2026, 10, 19, 23, 27, 0, 0)), 60_050);
  assert.equal(msUntilNextMinute(new Date(2026, 10, 19, 23, 27, 59, 900)), 150);
});

test("every letter of the seven weekdays has a glyph and the layout is gapped", () => {
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  for (const day of days) {
    assert.ok([...day].every(hasGlyph), day);
    assert.equal(layoutWord(day).glyphs.length, day.length);
  }
  const thursday = layoutWord("Thursday");
  // T H U R S D A Y: the letters' own widths with seven gaps of 40.
  assert.equal(thursday.width, 44 + 44 + 44 + 46 + 42 + 48 + 50 + 50 + 7 * 40);
  assert.deepEqual(thursday.glyphs.slice(0, 2).map((glyph) => glyph.x), [0, 84]);
  assert.equal(layoutWord("Q").glyphs.length, 0);
});

const paleBackdrop = { washesLight: 0.9, swallowsDark: 0.02 };
const blackBackdrop = { washesLight: 0.2, swallowsDark: 0.8 };

test("the ink is near-white, or near-black only on a clearly light backdrop", () => {
  assert.equal(pickInk(paleBackdrop).color, "#141418");
  assert.equal(pickInk(blackBackdrop).color, "#fafafc");
  // Mostly bright with a sizeable dark part: black would vanish there.
  assert.equal(pickInk({ washesLight: 0.7, swallowsDark: 0.3 }).color, "#fafafc");
  // Mid tones lose neither ink badly, so the default stays.
  assert.equal(pickInk({ washesLight: 0.1, swallowsDark: 0.1 }).color, "#fafafc");
});

test("dark ink on show is kept through a small change, so a video does not flicker", () => {
  const near = { washesLight: 0.5, swallowsDark: 0.2 };
  assert.equal(pickInk(near).color, "#fafafc");
  assert.equal(pickInk(near, pickInk(paleBackdrop)).color, "#141418");
  assert.equal(pickInk(blackBackdrop, pickInk(paleBackdrop)).color, "#fafafc");
});

test("no backdrop or a damaged one falls back to white ink", () => {
  assert.deepEqual(pickInk(null), FALLBACK_INK);
  assert.deepEqual(pickInk({ washesLight: Number.NaN, swallowsDark: 0 }), FALLBACK_INK);
});

test("a saved tint from an older version reads as white ink", () => {
  assert.deepEqual(savedInk("#c02020"), FALLBACK_INK);
  assert.deepEqual(savedInk(null), FALLBACK_INK);
  assert.equal(savedInk("#141418").color, "#141418");
});

test("a picked colour is drawn as picked, with a halo that contrasts with it", () => {
  assert.equal(customInk("#FFE08A").color, "#FFE08A");
  assert.match(customInk("#FFE08A").edge, /^rgba\(0, 0, 0/);
  assert.match(customInk("#101030").edge, /^rgba\(255, 255, 255/);
});

test("the saved clock colour falls back to the default field by field", () => {
  for (const damaged of [undefined, null, "custom", 7, {}]) {
    assert.deepEqual(normalizeClockColor(damaged), DEFAULT_CLOCK_COLOR);
  }
  assert.deepEqual(normalizeClockColor({ mode: "custom", color: "#ab12cd" }), { mode: "custom", color: "#AB12CD" });
  assert.deepEqual(normalizeClockColor({ mode: "custom", color: "red" }), { mode: "custom", color: "#FFFFFF" });
  assert.deepEqual(normalizeClockColor({ mode: "neon", color: "#000000" }), { mode: "auto", color: "#000000" });
});

test("a change to dark ink waits for two looks in a row; light ink comes back at once", () => {
  const light = pickInk(blackBackdrop);
  const dark = pickInk(paleBackdrop);
  const once = settleInk({ shown: light, pending: null }, dark);
  assert.deepEqual(once, { shown: light, pending: dark });
  assert.deepEqual(settleInk(once, dark), { shown: dark, pending: null });
  // A video that has gone dark again drops the wait.
  assert.deepEqual(settleInk(once, light), { shown: light, pending: null });
  assert.deepEqual(settleInk({ shown: dark, pending: null }, light), { shown: light, pending: null });
});

test("a small drift keeps the colour on show", () => {
  const shown = customInk("#C02020");
  assert.deepEqual(settleInk({ shown, pending: null }, customInk("#CC2A18")), { shown, pending: null });
});
