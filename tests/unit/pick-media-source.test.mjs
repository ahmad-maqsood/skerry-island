import assert from "node:assert/strict";
import test from "node:test";
import { pickMediaSource } from "../../src/features/media/pickMediaSource.ts";

const order = [{ id: "spotify" }, { id: "appleMusic" }, { id: "chrome" }];

test("a playing player wins over a paused one ranked above it", () => {
  const sessions = [{ id: "spotify", key: "spotify", playing: false }, { id: "appleMusic", key: "appleMusic", playing: true }];
  assert.equal(pickMediaSource(sessions, order), "appleMusic");
});

test("among players playing at once, the one ranked first wins", () => {
  const sessions = [{ id: "chrome", key: "chrome", playing: true }, { id: "appleMusic", key: "appleMusic", playing: true }];
  assert.equal(pickMediaSource(sessions, order), "appleMusic");
  assert.equal(pickMediaSource(sessions, [{ id: "chrome" }, { id: "appleMusic" }]), "chrome");
});

test("with none playing the first open one is followed; none listed gives null", () => {
  assert.equal(pickMediaSource([{ id: "chrome", key: "chrome", playing: false }, { id: "appleMusic", key: "appleMusic", playing: false }], order), "appleMusic");
  assert.equal(pickMediaSource([{ id: "foobar", key: "foobar", playing: true }], order), null);
  assert.equal(pickMediaSource([], order), null);
});

test("a pinned player is followed while it is open, even paused and ranked below a playing one", () => {
  const sessions = [{ id: "spotify", key: "spotify", playing: true }, { id: "chrome", key: "chrome", playing: false }];
  assert.equal(pickMediaSource(sessions, order, "chrome"), "chrome");
  assert.equal(pickMediaSource(sessions, order, "appleMusic"), "spotify");
  assert.equal(pickMediaSource(sessions, order, null), "spotify");
});

test("two sessions of one app are two players: the playing one is followed, and either can be pinned", () => {
  const firefox = "308046B0AF4A39CB";
  const sessions = [{ id: firefox, key: firefox, playing: false }, { id: firefox, key: `${firefox}#2`, playing: true }];
  const browserOrder = [{ id: firefox }];
  assert.equal(pickMediaSource(sessions, browserOrder), `${firefox}#2`, "the playing tab, not the first");
  assert.equal(pickMediaSource(sessions, browserOrder, firefox), firefox, "the first tab, picked");
  assert.equal(pickMediaSource(sessions, browserOrder, `${firefox}#3`), `${firefox}#2`, "a pick that is gone is ignored");
  assert.equal(pickMediaSource(sessions.map((session) => ({ ...session, playing: false })), browserOrder), firefox);
});
