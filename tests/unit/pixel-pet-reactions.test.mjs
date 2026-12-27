import assert from "node:assert/strict";
import test from "node:test";
import {
  floorMoodFrame, lowBattery, NAP_STEP, reactPets, REACTION_FRESH_MS, REACTION_STEPS, takeReaction,
} from "../../src/features/pixel-cat/reactions.ts";

test("each lane plays a reaction once", () => {
  reactPets("cheer", 1000);
  assert.equal(takeReaction("bar", 1000), "cheer");
  assert.equal(takeReaction("bar", 1001), null);
  assert.equal(takeReaction("floor", 1002), "cheer");
});

test("an old reaction is dropped", () => {
  reactPets("charger", 1000);
  assert.equal(takeReaction("bar", 1001 + REACTION_FRESH_MS), null);
});

test("sleepy only on battery at a low level", () => {
  assert.equal(lowBattery({ percent: 20, isPluggedIn: false }), true);
  assert.equal(lowBattery({ percent: 21, isPluggedIn: false }), false);
  assert.equal(lowBattery({ percent: 5, isPluggedIn: true }), false);
});

test("a pet out plays the beat and one at home stays in", () => {
  const pet = { pose: "walk", x: 10, moveMs: 500, facing: 1, prop: null, arc: 4, presence: "out", mood: "sleep" };
  const now = { cat: pet, dog: { ...pet, presence: "home" }, toy: null, fx: null };
  const cheer = floorMoodFrame(now, REACTION_STEPS.cheer[1]);
  assert.equal(cheer.cat.pose, "wave");
  assert.equal(cheer.cat.moveMs, 0);
  assert.equal(cheer.dog.presence, "home");
  assert.equal(cheer.dog.mood, "alert");
  assert.equal(floorMoodFrame(now, NAP_STEP).dog.mood, "sleep");
});
