import assert from "node:assert/strict";
import test from "node:test";
import { offeredSources } from "../../src/features/media/offeredSources.ts";
import { pickMediaSource } from "../../src/features/media/pickMediaSource.ts";

const firefox = "308046B0AF4A39CB";
const session = (id, key, playing = true) => ({ id, key, playing });

test("Firefox with one session for all its tabs is one player, so no switcher", () => {
  // Spotify in one tab and a WhatsApp voice note in another reach Windows as one Firefox session.
  const sessions = [session(firefox, firefox)];
  assert.equal(offeredSources(sessions, []).length, 1);
  assert.equal(pickMediaSource(sessions, [{ id: firefox }]), firefox);
});

test("two apps, or two sessions of one app, are two players", () => {
  assert.equal(offeredSources([session("Spotify.exe", "Spotify.exe"), session(firefox, firefox)], []).length, 2);
  assert.equal(offeredSources([session(firefox, firefox), session(firefox, `${firefox}#2`)], []).length, 2);
});

test("archived apps are not offered, and what is left keeps its order", () => {
  const sessions = [session("Spotify.exe", "Spotify.exe"), session("chrome.exe", "chrome.exe"), session(firefox, firefox)];
  assert.deepEqual(offeredSources(sessions, [{ id: "chrome.exe" }]).map((entry) => entry.key), ["Spotify.exe", firefox]);
  assert.deepEqual(offeredSources(sessions, sessions.map(({ id }) => ({ id }))), []);
  assert.deepEqual(offeredSources([], [{ id: "chrome.exe" }]), []);
});
