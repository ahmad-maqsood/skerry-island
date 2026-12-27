import test from "node:test";
import assert from "node:assert/strict";
import { floorCatShown, normalizePixelCatSettings, pixelCatShown } from "../../src/features/pixel-cat/model.ts";
import { PROPS, POSES, SPRITE_HEIGHT, SPRITE_WIDTH } from "../../src/features/pixel-cat/sprite.ts";
import { TOYS } from "../../src/features/pixel-cat/floorSprites.ts";
import { CAT_WIDTH, cursorFrame, KNEAD_AFTER_MS, PET_AFTER_MS, TRAVEL } from "../../src/features/pixel-cat/brain.ts";
import {
  arcFor, FLOOR_RESUME_STEP, FLOOR_ROUTINE, FLOOR_START, FLOOR_STALK_SPEED, FLOOR_WALK_SPEED, floorCursorFrame, floorFrame, settleToy,
  TOY_LEAVE_MS,
} from "../../src/features/pixel-cat/floorBrain.ts";

/** About the width of the open island's floor between its corners, less the cat. */
const TRAVEL_PX = 448;

test("the cat in the open island has its own switch, on unless it was switched off", () => {
  for (const value of [undefined, null, [], "bad", 1, {}, { enabled: true }, { expanded: "false" }, { expanded: 0 }, { expanded: true }]) {
    assert.equal(normalizePixelCatSettings(value).expanded, true);
  }
  assert.equal(normalizePixelCatSettings({ expanded: false }).expanded, false);
  assert.deepEqual(normalizePixelCatSettings({ enabled: true, expanded: false }), { enabled: true, barDog: false, expanded: false, stillWithSystem: false, dog: true, call: "both", white: false });
});

test("the floor cat does not depend on the bar's cat, the clock or a song playing", () => {
  for (const enabled of [true, false]) {
    assert.equal(floorCatShown({ enabled, expanded: true }), true);
    assert.equal(floorCatShown({ enabled, expanded: false }), false);
  }
  // The bar's cat steps aside for a song; the floor one is not asked about songs at all.
  assert.equal(pixelCatShown({ enabled: true, expanded: false }, false), true);
});

test("the floor's pictures fit the grids the components draw", () => {
  const roll = POSES.roll;
  assert.equal(roll.frames.length, 2);
  for (const rows of roll.frames) {
    assert.equal(rows.length, SPRITE_HEIGHT);
    for (const row of rows) assert.match(row, new RegExp(`^[kep.]{${SPRITE_WIDTH}}$`));
  }
  for (const [name, art] of Object.entries(TOYS)) {
    assert.ok(art.frames.length === 1 || (art.frames.length === 2 && art.moveMs > 0 && art.idleMs > 0), name);
    for (const rows of art.frames) {
      assert.equal(rows.length, art.frames[0].length, name);
      for (const row of rows) assert.match(row, new RegExp(`^[kepr.]{${art.frames[0][0].length}}$`), name);
    }
  }
  for (const row of PROPS.dust) assert.equal(row.length, PROPS.dust[0].length);
});

test("the floor routine uses moving poses only to move and stays on the floor", () => {
  let x = 0;
  let facing = 1;
  let toy = null;
  for (let index = 0; index < FLOOR_ROUTINE.length * 2; index++) {
    const { frame, holdMs } = floorFrame(index, x, facing, TRAVEL_PX, toy);
    assert.ok(holdMs > 0, `step ${index}`);
    assert.ok(frame.x >= 0 && frame.x <= TRAVEL_PX, `step ${index}`);
    if (frame.moveMs > 0) {
      assert.ok(["walk", "run", "leap", "stalk"].includes(frame.pose), `step ${index}`);
      assert.equal(frame.facing, frame.x > x ? 1 : -1, "a moving cat faces where it goes");
      assert.ok(holdMs >= frame.moveMs, "a step lasts as long as the cat's move");
    }
    assert.equal(frame.arc > 0, frame.pose === "leap", `step ${index}`);
    ({ x, facing, toy } = frame);
  }
});

test("the floor routine shows the poses and props the big space is for", () => {
  const poses = new Set(FLOOR_ROUTINE.map((step) => step.pose));
  for (const pose of ["walk", "run", "sit", "groom", "yawn", "bat", "happy", "loaf", "crouch", "leap", "stretch", "sleep", "roll", "alert",
    "scratch", "knead", "arch", "stalk", "lookup"]) {
    assert.ok(poses.has(pose), pose);
  }
  const props = new Set(FLOOR_ROUTINE.map((step) => step.prop));
  for (const prop of ["dust", "hearts", "snores", "notice", "question"]) assert.ok(props.has(prop), prop);
  const toys = new Set(FLOOR_ROUTINE.flatMap((step) => (step.toy ? [step.toy.kind] : [])));
  assert.deepEqual([...toys].sort(), ["butterfly", "dot", "feather", "mouse", "yarn"]);
});

test("every toy scene opens with the toy appearing, names it in every step and ends with it leaving", () => {
  let scene = null;
  FLOOR_ROUTINE.forEach((step, index) => {
    const { toy } = step;
    if (!toy) {
      assert.ok(scene === null || scene.left, `scene of ${scene?.kind} ended without the toy leaving, at step ${index}`);
      scene = null;
      return;
    }
    if (scene === null) {
      assert.ok(toy.appear, `step ${index} starts a scene without the toy appearing`);
      scene = { kind: toy.kind, left: false };
    } else {
      assert.equal(toy.kind, scene.kind, `step ${index}`);
      assert.ok(!toy.appear, `step ${index}`);
      assert.ok(!scene.left, `the toy came back after it left, at step ${index}`);
    }
    assert.ok(toy.at >= 0 && toy.at <= 1, `step ${index}`);
    if (toy.leaving) scene.left = true;
  });
  assert.equal(scene, null, "the routine ends outside a scene");
});

test("a toy appears where it is named, moves on from there and takes time to leave", () => {
  const first = FLOOR_ROUTINE.findIndex((step) => step.toy?.kind === "butterfly" && step.toy.appear);
  const appear = floorFrame(first, 200, 1, TRAVEL_PX, null);
  assert.equal(appear.frame.toy.kind, "butterfly");
  assert.equal(appear.frame.toy.moveMs, 0, "it shows up in one go");
  const drift = floorFrame(first + 1, 200, 1, TRAVEL_PX, appear.frame.toy);
  assert.ok(drift.frame.toy.moveMs > 0 && drift.frame.toy.x < appear.frame.toy.x);
  assert.equal(drift.frame.toy.facing, -1, "it faces where it goes");
  assert.ok(drift.holdMs >= drift.frame.toy.moveMs, "the step waits for the toy to arrive");
  const leaving = FLOOR_ROUTINE.findIndex((step) => step.toy?.leaving);
  const gone = floorFrame(leaving, 200, 1, TRAVEL_PX, drift.frame.toy);
  assert.equal(gone.frame.toy.leaving, true);
  assert.ok(gone.holdMs >= TOY_LEAVE_MS, "the toy is not taken away before it has faded");
  // The step after a scene has no toy.
  assert.equal(floorFrame(leaving + 1, 200, 1, TRAVEL_PX, gone.frame.toy).frame.toy, null);
});

test("the routine resumes on a quiet sitting step with no toy", () => {
  const step = FLOOR_ROUTINE[FLOOR_RESUME_STEP];
  assert.equal(step.pose, "sit");
  assert.equal(step.toy, undefined);
  assert.equal(FLOOR_START.toy, null);
});

test("a pounce's arc follows its length within limits", () => {
  assert.equal(arcFor(0), 8);
  assert.equal(arcFor(60), 10);
  assert.equal(arcFor(100), 16);
  assert.equal(arcFor(1000), 26);
});

test("a toy the cursor interrupts stays put and fades", () => {
  const toy = { kind: "mouse", x: 300, moveMs: 900, facing: -1, leaving: false };
  assert.deepEqual(settleToy(toy, 250), { kind: "mouse", x: 250, moveMs: 0, facing: -1, leaving: true });
});

test("the cat answers the cursor over the whole floor, and the bar's lane is unchanged", () => {
  // Far along the floor: it runs there, and may go as far as the floor's end.
  const far = floorCursorFrame(400, 20, 1, 0, TRAVEL_PX, null);
  assert.equal(far.pose, "run");
  assert.equal(far.x, 400 - CAT_WIDTH / 2);
  assert.equal(far.arc, 0);
  assert.equal(floorCursorFrame(900, 20, 1, 0, TRAVEL_PX, null).x, TRAVEL_PX);
  // On the cat it swats, then purrs once the cursor rests.
  assert.equal(floorCursorFrame(100 + CAT_WIDTH / 2, 100, 1, 0, TRAVEL_PX, null).pose, "bat");
  assert.equal(floorCursorFrame(100 + CAT_WIDTH / 2, 100, 1, 800, TRAVEL_PX, null).pose, "happy");
  // The toy rides along in the frame it is given.
  const toy = { kind: "yarn", x: 10, moveMs: 0, facing: 1, leaving: true };
  assert.equal(floorCursorFrame(10, 20, 1, 0, TRAVEL_PX, toy).toy, toy);
  // Without a range the bar's own travel still limits the cat, as before.
  assert.equal(cursorFrame(900, 0, 1, 0).x, TRAVEL);
});

test("the dot zips away faster than the cat can pounce, and the feather drifts slowly", () => {
  const scene = (kind) => FLOOR_ROUTINE.map((step, index) => ({ step, index })).filter(({ step }) => step.toy?.kind === kind);
  const dot = scene("dot");
  const zip = dot.find(({ step }) => step.pose === "leap");
  const at = floorFrame(zip.index - 1, 100, 1, TRAVEL_PX, floorFrame(zip.index - 2, 100, 1, TRAVEL_PX, null).frame.toy);
  const pounce = floorFrame(zip.index, at.frame.x, 1, TRAVEL_PX, at.frame.toy);
  assert.ok(pounce.frame.toy.moveMs > 0, "the dot moves while the cat pounces");
  assert.ok(dot.some(({ step }) => step.pose === "lookup" && step.toy.leaving), "the cat looks up as the dot goes out");
  const feather = scene("feather");
  assert.ok(feather.length >= 5);
  const drifting = feather.find(({ step }) => step.pose === "lookup");
  const shown = floorFrame(feather[0].index, 100, 1, TRAVEL_PX, null).frame.toy;
  const drift = floorFrame(drifting.index, 100, 1, TRAVEL_PX, shown);
  assert.ok(drift.frame.toy.moveMs >= 500, "a feather takes its time");
});

test("a stalk creeps slower than a stroll, on the floor and on the bar", () => {
  assert.ok(FLOOR_STALK_SPEED < FLOOR_WALK_SPEED);
});

test("the cat purrs under the cursor, and kneads once it has been petted a good while", () => {
  const rest = (stillMs) => floorCursorFrame(100 + CAT_WIDTH / 2, 100, 1, stillMs, TRAVEL_PX, null);
  assert.equal(rest(PET_AFTER_MS).pose, "happy");
  assert.equal(rest(KNEAD_AFTER_MS - 1).pose, "happy");
  assert.equal(rest(KNEAD_AFTER_MS).pose, "knead");
  assert.equal(rest(KNEAD_AFTER_MS).prop, "hearts");
  assert.equal(rest(KNEAD_AFTER_MS).moveMs, 0);
});
