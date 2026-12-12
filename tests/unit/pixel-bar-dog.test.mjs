import test from "node:test";
import assert from "node:assert/strict";
import { barPetOf, normalizePixelCatSettings, pixelCatShown } from "../../src/features/pixel-cat/model.ts";
import { TRAVEL } from "../../src/features/pixel-cat/brain.ts";
import { BAR_DOG_RESUME_STEP, BAR_DOG_ROUTINE, dogCursorFrame, dogHomeFrame, dogRoutineFrame } from "../../src/features/pixel-cat/barDog.ts";
import { DOG_POSES } from "../../src/features/pixel-cat/dogSprite.ts";
import { POSES, poseArt } from "../../src/features/pixel-cat/sprite.ts";

test("the dog on the bar is off unless it was switched on, and never shares the bar with the cat", () => {
  for (const value of [undefined, null, [], "bad", 1, {}, { barDog: "true" }, { barDog: 1 }, { barDog: false }]) {
    assert.equal(normalizePixelCatSettings(value).barDog, false);
  }
  assert.equal(normalizePixelCatSettings({ barDog: true }).barDog, true);
  const both = normalizePixelCatSettings({ enabled: true, barDog: true });
  assert.equal(both.enabled, true);
  assert.equal(both.barDog, false);
});

test("a pet is on the bar for the cat or the dog, and steps aside while a song plays", () => {
  assert.equal(barPetOf({ enabled: true, barDog: false }), "cat");
  assert.equal(barPetOf({ enabled: false, barDog: true }), "dog");
  assert.equal(barPetOf({ enabled: false, barDog: false }), null);
  assert.equal(pixelCatShown({ enabled: false, barDog: true }, false), true);
  assert.equal(pixelCatShown({ enabled: false, barDog: true }, true), false);
  assert.equal(pixelCatShown({ enabled: false, barDog: false }, false), false);
});

test("the bar dog's day uses only dog poses, stays in its lane and ends sitting", () => {
  let x = 0;
  let facing = 1;
  BAR_DOG_ROUTINE.forEach((step, index) => {
    assert.ok(DOG_POSES[step.pose], `dog pose ${step.pose}`);
    assert.equal(step.toy, undefined, "the bar has no toys");
    const { frame, holdMs } = dogRoutineFrame(index, x, facing);
    assert.ok(frame.x >= 0 && frame.x <= TRAVEL);
    assert.ok(holdMs > 0);
    ({ x, facing } = frame);
  });
  assert.equal(BAR_DOG_ROUTINE[BAR_DOG_RESUME_STEP].pose, "sit");
});

test("the bar dog answers the cursor in its own poses and runs home from outside its lane", () => {
  assert.equal(dogCursorFrame(TRAVEL / 2 + 16, TRAVEL / 2, 1, 0).pose, "bark");
  assert.equal(dogCursorFrame(TRAVEL / 2 + 16, TRAVEL / 2, 1, 1000).pose, "happy");
  assert.equal(dogCursorFrame(TRAVEL / 2 + 16, TRAVEL / 2, 1, 4000).pose, "roll");
  assert.equal(dogCursorFrame(500, 0, 1, 0).pose, "run");
  assert.equal(dogHomeFrame(5), null);
  assert.equal(dogHomeFrame(-20)?.pose, "run");
});

test("a pose from the other pet's table draws as sitting instead of throwing", () => {
  // Switching the bar's cat for the dog left the cat's pose ("groom") in front of the dog's table.
  assert.equal(poseArt(DOG_POSES, "groom"), DOG_POSES.sit);
  assert.equal(poseArt(POSES, "bark"), POSES.sit);
  assert.equal(poseArt(DOG_POSES, "bark"), DOG_POSES.bark);
  assert.equal(poseArt(POSES, "groom"), POSES.groom);
  // Names on Object.prototype are not poses.
  assert.equal(poseArt(DOG_POSES, "constructor"), DOG_POSES.sit);
});
