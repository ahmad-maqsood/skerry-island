import assert from "node:assert/strict";
import test from "node:test";
import { ROUTINE, TRAVEL, cursorFrame, homeFrame } from "../../src/features/pixel-cat/brain.ts";
import { BAR_DOG_ROUTINE, dogCursorFrame, dogHomeFrame } from "../../src/features/pixel-cat/barDog.ts";
import { DOG_ROUTINE } from "../../src/features/pixel-cat/dogBrain.ts";
import { FLOOR_ROUTINE } from "../../src/features/pixel-cat/floorBrain.ts";
import { DOG_POSES } from "../../src/features/pixel-cat/dogSprite.ts";
import { POSES } from "../../src/features/pixel-cat/sprite.ts";

// CatFigure draws `poses[frame.pose]`, so a brain that names a pose its pet has no picture for
// breaks the drawing (before poseArt it threw and blanked the window; now it shows a sitting pet,
// which hides the mistake). Each brain must only ask for poses of its own pet's table.

const has = (poses, pose) => Object.prototype.hasOwnProperty.call(poses, pose);

test("every routine step uses a pose its pet can be drawn in", () => {
  for (const [name, steps, poses] of [
    ["the bar cat's day", ROUTINE, POSES],
    ["the floor cat's day", FLOOR_ROUTINE, POSES],
    ["the bar dog's day", BAR_DOG_ROUTINE, DOG_POSES],
    ["the floor dog's day", DOG_ROUTINE, DOG_POSES],
  ]) {
    for (const step of steps) assert.ok(has(poses, step.pose), `${name}: ${step.pose}`);
  }
});

test("every way the bar pets answer the cursor uses a pose of their own", () => {
  for (const cursorX of [-200, -40, -1, 0, 10, 30, 60, 80, 120, 300, 600]) {
    for (const x of [0, TRAVEL / 2, TRAVEL]) {
      for (const facing of [1, -1]) {
        for (const stillMs of [0, 800, 4000, 10_000]) {
          const where = `cursor ${cursorX}, at ${x}, facing ${facing}, still ${stillMs}ms`;
          assert.ok(has(POSES, cursorFrame(cursorX, x, facing, stillMs).pose), `cat, ${where}`);
          assert.ok(has(DOG_POSES, dogCursorFrame(cursorX, x, facing, stillMs).pose), `dog, ${where}`);
        }
      }
    }
  }
  for (const x of [-120, -30, -1, 0, 12]) {
    const cat = homeFrame(x);
    const dog = dogHomeFrame(x);
    if (cat) assert.ok(has(POSES, cat.pose), `cat running home from ${x}`);
    if (dog) assert.ok(has(DOG_POSES, dog.pose), `dog running home from ${x}`);
  }
});

test("each pet's table has the poses every brain falls back to", () => {
  // poseArt sits when a pose is missing, so both tables must have it.
  assert.ok(has(POSES, "sit"));
  assert.ok(has(DOG_POSES, "sit"));
});
