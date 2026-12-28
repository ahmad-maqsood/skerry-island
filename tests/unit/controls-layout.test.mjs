import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_TILE_COUNT, TILE_IDS, TILES_PER_PAGE, normalizeTiles, resolveTiles, tilePages, tilesToSave, unavailableTiles,
} from "../../src/features/quick-controls/controlsLayout.ts";
import { normalizeControlsSettings } from "../../src/features/quick-controls/storage.ts";

const LAPTOP = { radios: { wifi: true, bluetooth: false }, nightLight: false, battery: {}, muted: false, micMuted: false, darkMode: true, doNotDisturb: false };

test("the default tiles are three rows, with Stay awake among them", () => {
  const tiles = resolveTiles(null, unavailableTiles(LAPTOP));
  assert.equal(tiles.length, DEFAULT_TILE_COUNT);
  assert.deepEqual(tiles, TILE_IDS.slice(0, DEFAULT_TILE_COUNT));
  assert.ok(tiles.includes("keepAwake"));
  assert.ok(tiles.includes("doNotDisturb"));
});

test("a desktop PC gets other tiles where a laptop has its battery ones", () => {
  const tiles = resolveTiles(null, unavailableTiles({ ...LAPTOP, battery: null, radios: { wifi: null, bluetooth: null } }));
  for (const gone of ["wifi", "bluetooth", "batterySaver", "battery"]) assert.ok(!tiles.includes(gone), gone);
  assert.deepEqual(tiles, ["nightLight", "mute", "keepAwake", "darkMode", "doNotDisturb", "micMute", "screenshot", "screenOff", "lock"]);
});

test("a saved Focus mode tile becomes Do not disturb in the same place", () => {
  assert.deepEqual(normalizeTiles(["lock", "focusMode", "mute"]), ["lock", "doNotDisturb", "mute"]);
  assert.deepEqual(normalizeTiles(["focusMode", "doNotDisturb"]), ["doNotDisturb"]);
});

test("the music tile is last, so a laptop's first three rows stay as they were", () => {
  assert.equal(TILE_IDS.at(-1), "music");
  assert.ok(!resolveTiles(null, unavailableTiles(LAPTOP)).includes("music"));
  assert.deepEqual(resolveTiles(["music", "lock"], new Set(["music"])), ["lock"]);
  assert.deepEqual(tilesToSave(["music", "lock"], ["lock"], new Set(["music"])), ["lock", "music"]);
});

test("readings that are not in yet rule nothing out", () => {
  const unread = { radios: undefined, nightLight: undefined, battery: undefined, muted: undefined, micMuted: undefined, darkMode: undefined, doNotDisturb: undefined };
  assert.equal(unavailableTiles(unread).size, 0);
});

test("the user's tiles keep their order, and ones this PC lacks are kept for later", () => {
  const saved = ["lock", "battery", "wifi"];
  const unavailable = new Set(["battery"]);
  assert.deepEqual(resolveTiles(saved, unavailable), ["lock", "wifi"]);
  assert.deepEqual(tilesToSave(saved, ["wifi", "lock", "mute"], unavailable), ["wifi", "lock", "mute", "battery"]);
  assert.deepEqual(resolveTiles([], new Set()), []);
});

test("saved tile lists drop unknown and repeated entries", () => {
  assert.deepEqual(normalizeTiles(["lock", "hotspot", "lock", 3, "wifi"]), ["lock", "wifi"]);
  assert.deepEqual(normalizeControlsSettings({ tiles: ["mute"] }).tiles, ["mute"]);
  assert.equal(normalizeControlsSettings({ tiles: null, showWifi: false }).tiles, null);
});

test("tiles switched off in the first Controls settings stay off", () => {
  const { tiles } = normalizeControlsSettings({ showWifi: false, showMute: false, showBattery: true });
  assert.deepEqual(tiles, resolveTiles(null, new Set()).filter((tile) => tile !== "wifi" && tile !== "mute"));
  assert.equal(normalizeControlsSettings({ showWifi: true }).tiles, null);
});

test("the grid turns a page after nine tiles", () => {
  assert.deepEqual(tilePages([]), [[]]);
  assert.equal(tilePages(TILE_IDS.slice(0, TILES_PER_PAGE)).length, 1);
  const pages = tilePages(TILE_IDS.slice(0, TILES_PER_PAGE + 1));
  assert.deepEqual(pages.map((page) => page.length), [TILES_PER_PAGE, 1]);
  assert.deepEqual(tilePages(TILE_IDS).flat(), [...TILE_IDS]);
});
