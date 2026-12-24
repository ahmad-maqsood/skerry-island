import assert from "node:assert/strict";
import test from "node:test";
import { hoverFocusAction } from "../../src/windows/island/hoverFocus.ts";
import { gameModeEffects } from "../../src/windows/island/gameMode.ts";

const state = (overrides) => ({ expanded: true, hovering: true, entered: true, editing: false, blocked: false, ...overrides });

test("the expanded panel under the cursor takes the focus", () => {
  assert.equal(hoverFocusAction(state()), "take");
});

test("the collapsed island never takes the focus and hands back any it holds", () => {
  assert.equal(hoverFocusAction(state({ expanded: false })), "release");
  assert.equal(hoverFocusAction(state({ expanded: false, editing: true })), "release");
});

test("leaving the expanded panel hands the focus back", () => {
  assert.equal(hoverFocusAction(state({ hovering: false })), "release");
});

test("a panel opened by a shortcut keeps its focus until the cursor has been on it", () => {
  assert.equal(hoverFocusAction(state({ hovering: false, entered: false })), "none");
  assert.equal(hoverFocusAction(state({ expanded: false, hovering: false, entered: false })), "release");
});

test("a draft keeps the focus while the panel stays open", () => {
  assert.equal(hoverFocusAction(state({ hovering: false, editing: true })), "none");
});

test("game mode stops the island taking the focus but still lets it go", () => {
  assert.equal(hoverFocusAction(state({ blocked: true })), "none");
  assert.equal(hoverFocusAction(state({ blocked: true, hovering: false })), "release");
});

const here = { active: true, onIslandMonitor: true };
const elsewhere = { active: true, onIslandMonitor: false };
const on = { gameDoNotDisturb: true, gameHideIsland: false, gameHideExceptions: [] };

test("game mode only acts while a full-screen app is in front", () => {
  assert.deepEqual(gameModeEffects({ active: false, onIslandMonitor: false }, on), { quiet: false, hidden: false });
  assert.deepEqual(gameModeEffects(here, on), { quiet: true, hidden: false });
  assert.deepEqual(gameModeEffects(here, { gameDoNotDisturb: false, gameHideIsland: false, gameHideExceptions: [] }), { quiet: false, hidden: false });
});

test("a game on another monitor keeps the island quiet too", () => {
  assert.deepEqual(gameModeEffects(elsewhere, on), { quiet: true, hidden: false });
});

test("hiding in games applies on the island's monitor only, and a hidden island is quiet", () => {
  const hideOnly = { gameDoNotDisturb: false, gameHideIsland: true, gameHideExceptions: ["vlc.exe"] };
  assert.deepEqual(gameModeEffects({ ...here, app: "vlc.exe" }, hideOnly), { quiet: false, hidden: false });
  assert.deepEqual(gameModeEffects(here, hideOnly), { quiet: true, hidden: true });
  assert.deepEqual(gameModeEffects(elsewhere, hideOnly), { quiet: false, hidden: false });
});

test("hovering a tucked island opens it in one step only in hover mode, never in game mode", async () => {
  const { tuckedHoverOpensPanel } = await import("../../src/windows/island/tuckedHover.ts");
  assert.equal(tuckedHoverOpensPanel("hover", false), true);
  assert.equal(tuckedHoverOpensPanel("click", false), false);
  assert.equal(tuckedHoverOpensPanel("hover", true), false);
  assert.equal(tuckedHoverOpensPanel("click", true), false);
});

test("reading a message on the collapsed island takes the focus and a selection keeps it", () => {
  const reading = { expanded: false, hovering: true, entered: false, editing: false, blocked: false, reading: true };
  assert.equal(hoverFocusAction(reading), "take");
  assert.equal(hoverFocusAction({ ...reading, blocked: true }), "none");
  assert.equal(hoverFocusAction({ ...reading, hovering: false }), "release");
  assert.equal(hoverFocusAction({ ...reading, hovering: false, selecting: true }), "none");
});
