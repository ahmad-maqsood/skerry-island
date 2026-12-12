import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS, MARGIN_Y, normalizeSettings } from "../../src/features/appearance/settings.ts";

// skerry-settings has no version number: every release reads whatever an older one saved through
// normalizeSettings (docs/architecture/data-storage.md), and the settings are written back after
// that. So reading must be stable: normalizing an already normalized object changes nothing, or
// each load would drift the saved values a little more.

const JUNK = [null, undefined, "x", "", -1, 0, 1e9, NaN, Infinity, true, false, [], {}, [1, 2], { a: 1 }];

test("normalizing the defaults, nothing, or a normalized object changes nothing", () => {
  assert.deepEqual(normalizeSettings(DEFAULT_SETTINGS), DEFAULT_SETTINGS);
  for (const saved of [null, undefined, {}]) {
    const once = normalizeSettings(saved);
    assert.deepEqual(normalizeSettings(once), once);
  }
});

test("every setting reads the same after a second pass, whatever value was saved", () => {
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    for (const junk of JUNK) {
      const once = normalizeSettings({ [key]: junk });
      assert.deepEqual(normalizeSettings(once), once, `${key} = ${JSON.stringify(junk)}`);
    }
  }
});

test("settings saved by older versions keep reading as documented", () => {
  // Version 2.x saved liquid glass as appearanceMode, before material existed.
  assert.equal(normalizeSettings({ appearanceMode: "liquidGlass" }).material, "liquidGlass");
  assert.equal(normalizeSettings({ appearanceMode: "classic" }).material, "midnight");
  // A valid material wins over the old field.
  assert.equal(normalizeSettings({ material: "graphite", appearanceMode: "liquidGlass" }).material, "graphite");
  // The old flat fill, "classic", reads as the default Midnight.
  assert.equal(normalizeSettings({ material: "classic" }).material, "midnight");
});

test("numbers are clamped to their limits and stay there", () => {
  assert.equal(normalizeSettings({ marginY: 1e9 }).marginY, MARGIN_Y.max);
  assert.equal(normalizeSettings({ marginY: -1e9 }).marginY, MARGIN_Y.min);
  assert.equal(normalizeSettings({ marginY: Number.NaN }).marginY, MARGIN_Y.default);
});
