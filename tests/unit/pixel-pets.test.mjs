import test from "node:test";
import assert from "node:assert/strict";
import { floorDogShown, normalizePixelCatSettings } from "../../src/features/pixel-cat/model.ts";
import { CAT_WIDTH, cursorFrame } from "../../src/features/pixel-cat/brain.ts";
import { DOG_POSES } from "../../src/features/pixel-cat/dogSprite.ts";
import { DOG_ROUTINE } from "../../src/features/pixel-cat/dogBrain.ts";
import { SPRITE_HEIGHT, SPRITE_WIDTH, PROPS, POSES } from "../../src/features/pixel-cat/sprite.ts";
import { BRAWL, BRAWL_COLUMNS, CAT_HOUSE, DOG_HOUSE, HOUSE_COLUMNS, HOUSE_ROWS, PEEK_EYES } from "../../src/features/pixel-cat/houseSprites.ts";
import { homeX, HOUSE_WIDTH } from "../../src/features/pixel-cat/houses.ts";
import { ACT_CYCLE, ACTS, CAT_CHAPTER_COUNT, DOG_CHAPTER_COUNT, chapterSteps, catSoloBeats, dogSoloBeats } from "../../src/features/pixel-cat/petScenes.ts";
import { advance, applyBeat, newDirector, planAct, prelude, startPets, stillFrame } from "../../src/features/pixel-cat/petDirector.ts";
import { answerFrame, noticeFrame, pickedByKey, whoComes } from "../../src/features/pixel-cat/petCall.ts";

const TRAVEL = 448;
const MOVING = ["walk", "run", "leap", "stalk", "sniff"];

test("the dog is on unless it was switched off, and who is called reads as both unless set", () => {
  for (const value of [undefined, null, [], "bad", 1, {}, { dog: "false" }, { dog: 0 }, { call: "everyone" }, { call: 1 }]) {
    const settings = normalizePixelCatSettings(value);
    assert.equal(settings.dog, true);
    assert.equal(settings.call, "both");
  }
  assert.equal(normalizePixelCatSettings({ dog: false }).dog, false);
  for (const call of ["cat", "dog", "both"]) assert.equal(normalizePixelCatSettings({ call }).call, call);
});

test("the dog lives on the open island's floor, so it needs that switch", () => {
  assert.equal(floorDogShown({ expanded: true, dog: true }), true);
  assert.equal(floorDogShown({ expanded: true, dog: false }), false);
  assert.equal(floorDogShown({ expanded: false, dog: true }), true);
});

test("every dog pose fits the grid, and a pose that blinks has its open eye under the blink", () => {
  for (const [name, art] of Object.entries(DOG_POSES)) {
    assert.ok(art.frames.length === 1 || ([2, 4].includes(art.frames.length) && art.frameMs > 0), name);
    for (const rows of art.frames) {
      assert.equal(rows.length, SPRITE_HEIGHT, name);
      for (const row of rows) assert.match(row, new RegExp(`^[kdepc.]{${SPRITE_WIDTH}}$`), name);
      if (art.blink) assert.equal(rows[art.blink.y][art.blink.x], "e", name);
    }
  }
  for (const [name, art] of Object.entries(POSES)) {
    for (const rows of art.frames) for (const row of rows) assert.match(row, /^[kepwr.]+$/, name);
  }
});

test("the houses, the peeking eyes and the fight cloud are rectangular", () => {
  for (const house of [CAT_HOUSE, DOG_HOUSE]) {
    assert.equal(house.length, HOUSE_ROWS);
    for (const row of house) assert.match(row, new RegExp(`^[rwe.]{${HOUSE_COLUMNS}}$`));
  }
  for (const row of PEEK_EYES) assert.match(row, /^[k.]+$/);
  for (const rows of BRAWL) for (const row of rows) assert.match(row, new RegExp(`^[kdp.]{${BRAWL_COLUMNS}}$`));
  for (const rows of [PROPS.bark, PROPS.dirt]) for (const row of rows) assert.equal(row.length, rows[0].length);
});

test("each pet's house sits just outside its end of the floor", () => {
  assert.equal(homeX("cat", TRAVEL), -(HOUSE_WIDTH + CAT_WIDTH) / 2);
  assert.equal(homeX("dog", TRAVEL), TRAVEL + (HOUSE_WIDTH + CAT_WIDTH) / 2);
});

test("the dog's routine has chapters, toy scenes that open and close, and stays on the floor", () => {
  assert.ok(DOG_CHAPTER_COUNT >= 6 && CAT_CHAPTER_COUNT >= 6);
  assert.equal(DOG_ROUTINE[0].chapter, true);
  const poses = new Set(DOG_ROUTINE.map((step) => step.pose));
  for (const pose of ["walk", "run", "sit", "sniff", "bark", "bow", "dig", "roll", "sleep", "down", "happy", "growl", "yawn", "alert", "leap"]) assert.ok(poses.has(pose), pose);
  let scene = null;
  DOG_ROUTINE.forEach((step, index) => {
    const { toy } = step;
    if (!toy) {
      assert.ok(scene === null || scene.left, `a toy scene ended without the toy leaving at step ${index}`);
      scene = null;
      return;
    }
    if (scene === null) {
      assert.ok(toy.appear, `step ${index}`);
      scene = { kind: toy.kind, left: false };
    } else {
      assert.equal(toy.kind, scene.kind, `step ${index}`);
      assert.ok(!toy.appear, `step ${index}`);
    }
    if (toy.leaving) scene.left = true;
  });
  assert.equal(scene, null);
  for (const step of DOG_ROUTINE) if (step.to !== undefined) assert.ok(MOVING.includes(step.pose), step.pose);
});

test("chapters of a routine are played whole, one after the other, wrapping round", () => {
  const starts = DOG_ROUTINE.flatMap((step, index) => (step.chapter ? [index] : []));
  const all = chapterSteps(DOG_ROUTINE, starts, 0, starts.length);
  assert.equal(all.length, DOG_ROUTINE.length);
  const wrap = chapterSteps(DOG_ROUTINE, starts, starts.length - 1, 2);
  assert.equal(wrap[0], DOG_ROUTINE[starts.at(-1)]);
  assert.equal(wrap.at(-1), DOG_ROUTINE[starts[0] + (starts[1] - starts[0]) - 1]);
});

test("while one pet is indoors the other has its own day, and the house reacts to it", () => {
  const cat = catSoloBeats({ cat: 0, dog: 0 }, CAT_CHAPTER_COUNT);
  assert.ok(cat.every((beat) => beat.cat && !beat.dog && beat.homeMood?.dog));
  assert.ok(cat.some((beat) => beat.homeMood.dog === "alert"), "the dog wakes for a dash");
  assert.ok(cat.some((beat) => beat.homeMood.dog === "peek"), "the dog peeks at a toy");
  const dog = dogSoloBeats({ cat: 0, dog: 0 }, DOG_CHAPTER_COUNT);
  assert.ok(dog.every((beat) => beat.dog && !beat.cat && beat.homeMood?.cat));
  assert.ok(dog.some((beat) => beat.homeMood.cat === "alert"), "the cat wakes for a bark");
  assert.ok(dog.some((beat) => beat.homeMood.cat === "sleep"), "the cat sleeps through the quiet bits");
});

const COMBOS = [["out", "out"], ["out", "home"], ["home", "out"], ["home", "home"]];
const at = (presence, pet, pets) => ({ ...pets[pet], presence });

test("between acts each pet gets to where the next act needs it, through its own door", () => {
  for (const [catPlace, dogPlace] of COMBOS) {
    for (const id of ACT_CYCLE) {
      let pets = startPets(true);
      pets = { ...pets, cat: { ...at(catPlace, "cat", pets), x: catPlace === "home" ? homeX("cat", TRAVEL) : 100 }, dog: { ...at(dogPlace, "dog", pets), x: dogPlace === "home" ? homeX("dog", TRAVEL) : 300 } };
      for (const beat of prelude(pets, ACTS[id].need)) pets = applyBeat(pets, beat, TRAVEL).pets;
      assert.equal(pets.cat.presence, ACTS[id].need.cat, `${id} from ${catPlace}/${dogPlace}`);
      assert.equal(pets.dog.presence, ACTS[id].need.dog, `${id} from ${catPlace}/${dogPlace}`);
    }
  }
});

test("a pet going indoors runs to its door and the next beat has it inside", () => {
  const pets = { ...startPets(true), cat: { ...startPets(true).cat, presence: "out", x: 200 } };
  const [run, slip] = prelude(pets, { cat: "home", dog: "home" });
  const running = applyBeat(pets, run, TRAVEL);
  assert.equal(running.pets.cat.x, homeX("cat", TRAVEL));
  assert.equal(running.pets.cat.presence, "out", "still seen on the floor while it runs");
  assert.ok(running.pets.cat.moveMs > 0 && running.holdMs >= running.pets.cat.moveMs);
  assert.equal(applyBeat(running.pets, slip, TRAVEL).pets.cat.presence, "home");
});

test("every act and solo day plays through within the floor, with pets only indoors at their own house", () => {
  let director = newDirector(true);
  const seen = new Set();
  let acts = 0;
  let beats = 0;
  // Two rounds of the whole cycle of acts.
  while (acts < ACT_CYCLE.length * 2 && beats < 4000) {
    if (director.queue.length === 0) acts++;
    const out = advance(director, TRAVEL);
    director = out.director;
    beats++;
    assert.ok(out.holdMs >= 200, "a beat takes time");
    for (const pet of ["cat", "dog"]) {
      const frame = out.frame[pet];
      if (frame.presence === "home") assert.equal(frame.x, homeX(pet, TRAVEL), `${pet} indoors stands at its door`);
      else if (frame.moveMs === 0 || frame.x >= 0) assert.ok(frame.x >= Math.min(0, homeX("cat", TRAVEL)) && frame.x <= homeX("dog", TRAVEL), `${pet} stays near the floor`);
      if (frame.moveMs > 0) {
        assert.ok(MOVING.includes(frame.pose), `${pet} moves in ${frame.pose}`);
        assert.ok(out.holdMs >= frame.moveMs, "a beat lasts as long as the move in it");
      }
      assert.equal(frame.arc > 0, frame.pose === "leap", `${pet} ${frame.pose}`);
    }
    if (out.frame.fx) seen.add("fx");
    if (out.frame.toy) seen.add(out.frame.toy.kind);
  }
  assert.ok(beats < 4000, "the cycle comes round");
  for (const kind of ["fx", "ball", "bone", "mouse", "yarn"]) assert.ok(seen.has(kind), kind);
});

test("in the war both pets vanish into the cloud and go home angry, and nothing else is hidden", () => {
  const war = ACTS.war.beats({ cat: 0, dog: 0 }, true);
  const cloud = war.filter((beat) => beat.fx);
  assert.equal(cloud.length, 1);
  assert.equal(cloud[0].cat.presence, "hidden");
  assert.equal(cloud[0].dog.presence, "hidden");
  assert.ok(cloud[0].cat.ms >= 3000, "the fight lasts a while");
  const home = war.filter((beat) => beat.cat?.presence === "home" && beat.dog?.presence === "home");
  assert.equal(home.length, 1);
  assert.equal(home[0].cat.mood, "alert");
  assert.ok(war.indexOf(home[0]) > war.indexOf(cloud[0]));
  assert.deepEqual(ACT_CYCLE.filter((id) => id === "war").length, 1);
  assert.ok(ACT_CYCLE.indexOf("truce") === ACT_CYCLE.indexOf("war") + 1, "peace follows the war");
});

test("the war ends with both indoors, so the truce brings them out through their doors", () => {
  let pets = { ...startPets(true), cat: { ...startPets(true).cat, presence: "out", x: 100 }, dog: { ...startPets(true).dog, presence: "out", x: 300 } };
  for (const beat of [...prelude(pets, ACTS.war.need), ...ACTS.war.beats({ cat: 0, dog: 0 }, true)]) pets = applyBeat(pets, beat, TRAVEL).pets;
  assert.equal(pets.cat.presence, "home");
  assert.equal(pets.dog.presence, "home");
  const exit = prelude(pets, ACTS.truce.need);
  assert.equal(exit.length, 1);
  assert.ok(exit[0].cat && exit[0].dog);
});

test("without the dog the cat has the floor to itself and plays its whole day", () => {
  const director = newDirector(false);
  assert.equal(director.pets.cat.presence, "out");
  const plan = planAct(director);
  assert.equal(plan.id, "catAlone");
  assert.equal(plan.beats.filter((beat) => beat.dog).length, 0);
  assert.equal(advance(director, TRAVEL).director.next, 0, "it stays on the one act");
  assert.equal(stillFrame(true).cat.presence, "out");
  assert.equal(stillFrame(true).dog.presence, "home");
});

test("the setting, or a held key, picks who comes when called, and without a dog only the cat", () => {
  assert.deepEqual(whoComes("both", true, null), { cat: true, dog: true });
  assert.deepEqual(whoComes("cat", true, null), { cat: true, dog: false });
  assert.deepEqual(whoComes("dog", true, null), { cat: false, dog: true });
  assert.deepEqual(whoComes("cat", true, "dog"), { cat: false, dog: true });
  assert.deepEqual(whoComes("dog", true, "cat"), { cat: true, dog: false });
  for (const call of ["cat", "dog", "both"]) assert.deepEqual(whoComes(call, false, "dog"), { cat: true, dog: false });
  assert.equal(pickedByKey(true, false), "dog");
  assert.equal(pickedByKey(false, true), "cat");
  assert.equal(pickedByKey(false, false), null);
  assert.equal(pickedByKey(true, true), null);
});

const BOTH_HOME = () => {
  const pets = startPets(true);
  const home = (pet) => ({ ...pets[pet], x: homeX(pet, TRAVEL), presence: "home", mood: "sleep" });
  return { cat: home("cat"), dog: home("dog"), toy: null, fx: null };
};

test("a call brings the pets it names out of their houses and leaves the other where it is", () => {
  const now = BOTH_HOME();
  const x = { cat: now.cat.x, dog: now.dog.x };
  const dogOnly = noticeFrame(now, x, 300, { cat: false, dog: true });
  assert.equal(dogOnly.dog.presence, "out");
  assert.equal(dogOnly.dog.pose, "alert");
  assert.equal(dogOnly.dog.prop, "notice");
  assert.equal(dogOnly.cat.presence, "home");
  assert.equal(dogOnly.cat.mood, "peek", "the cat looks out to see what is going on");
  const both = noticeFrame(now, x, 300, { cat: true, dog: true });
  assert.equal(both.cat.presence, "out");
  assert.equal(both.dog.presence, "out");
});

test("a pet that was not called sits out the visit with its back to the cursor", () => {
  const now = BOTH_HOME();
  const out = { ...now, cat: { ...now.cat, presence: "out", x: 100 } };
  const frame = noticeFrame(out, { cat: 100, dog: now.dog.x }, 400, { cat: false, dog: true });
  assert.equal(frame.cat.pose, "sit");
  assert.equal(frame.cat.facing, -1, "a cursor to its right: it faces away, to the left");
});

test("the dog answers a call as the cat does, in its own poses, and both stand side by side", () => {
  const now = BOTH_HOME();
  const out = noticeFrame(now, { cat: now.cat.x, dog: now.dog.x }, 200, { cat: true, dog: true });
  // Far from the cursor: they run over.
  const far = answerFrame({ ...out, cat: { ...out.cat, x: 0 }, dog: { ...out.dog, x: 400 } }, { cat: 0, dog: 400 }, 200, 0, { cat: true, dog: true }, TRAVEL);
  assert.equal(far.cat.pose, "run");
  assert.equal(far.dog.pose, "run");
  assert.ok(far.cat.x > far.dog.x, "side by side, the cat to the right of the dog, not on top of it");
  // On the dog the cursor makes it bark; resting there it pants happily, and petted a while it rolls over.
  const dogAt = (stillMs) => answerFrame({ ...out, dog: { ...out.dog, x: 100, moveMs: 0 } }, { cat: 300, dog: 100 }, 100 + CAT_WIDTH / 2, stillMs, { cat: false, dog: true }, TRAVEL).dog;
  assert.equal(dogAt(0).pose, "bark");
  assert.equal(dogAt(0).prop, "bark");
  assert.equal(dogAt(800).pose, "happy");
  assert.equal(dogAt(3300).pose, "roll");
  // The cat alone is the bar's cat.
  const catOnly = answerFrame({ ...out, cat: { ...out.cat, x: 100, moveMs: 0 } }, { cat: 100, dog: 300 }, 100 + CAT_WIDTH / 2, 0, { cat: true, dog: false }, TRAVEL);
  assert.equal(catOnly.cat.pose, cursorFrame(100 + CAT_WIDTH / 2, 100, 1, 0, 0, TRAVEL).pose);
  assert.equal(catOnly.dog.pose, "sit");
});

test("nothing changes when the pets are already doing what the cursor asks", () => {
  const now = BOTH_HOME();
  const out = noticeFrame(now, { cat: now.cat.x, dog: now.dog.x }, 200, { cat: true, dog: false });
  const who = { cat: true, dog: false };
  const first = answerFrame(out, { cat: out.cat.x, dog: out.dog.x }, 200, 0, who, TRAVEL);
  assert.ok(first, "the cat runs off to the cursor");
  // Arrived: it swats at the cursor, and then there is nothing new to show.
  const second = answerFrame(first, { cat: first.cat.x, dog: first.dog.x }, 200, 0, who, TRAVEL);
  assert.equal(second.cat.pose, "bat");
  assert.equal(answerFrame(second, { cat: second.cat.x, dog: second.dog.x }, 200, 0, who, TRAVEL), null);
});

test("without a cat the dog comes out and has the floor to itself", () => {
  let director = newDirector(true, false);
  let dogCameOut = false;
  for (let beat = 0; beat < 200; beat++) {
    const played = advance(director, TRAVEL);
    director = played.director;
    assert.equal(played.frame.cat.presence, "home");
    dogCameOut ||= played.frame.dog.presence === "out";
  }
  assert.ok(dogCameOut);
  assert.equal(stillFrame(true, false).dog.presence, "out");
  assert.deepEqual(whoComes("cat", true, "cat", false), { cat: false, dog: true });
});
