import assert from "node:assert/strict";
import test from "node:test";
import { APPEARANCE_SETTING_KEYS, DEFAULT_SETTINGS, normalizeSettings } from "../../src/features/appearance/settings.ts";

test("the music waves keep moving with Windows animations off unless asked to hold still", () => {
  assert.equal(DEFAULT_SETTINGS.musicWavesStillWithSystem, false);
  for (const value of [undefined, "yes", 1, false]) {
    assert.equal(normalizeSettings({ musicWavesStillWithSystem: value }).musicWavesStillWithSystem, false);
  }
  assert.equal(normalizeSettings({ musicWavesStillWithSystem: true }).musicWavesStillWithSystem, true);
  // Behaviour, so resetting the appearance or applying a preset leaves it alone.
  assert.equal(APPEARANCE_SETTING_KEYS.includes("musicWavesStillWithSystem"), false);
});
