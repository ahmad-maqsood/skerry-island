import assert from "node:assert/strict";
import test from "node:test";
import { CAPSULE_SHAPE_ENABLED, CAPSULE_TOP_GAP, shapedSettings, withIslandShape } from "../../src/features/appearance/islandShape.ts";
import { isGlass, normalizeSettings, withAppearanceFrom } from "../../src/features/appearance/settings.ts";
import { resolveSchemeColors } from "../../src/features/appearance/theme.ts";

const capsule = (fields = {}) => ({ ...normalizeSettings(null), islandShape: "capsule", ...fields });

test("saved settings without a shape keep the notch; a saved capsule only while it is offered", () => {
  assert.equal(normalizeSettings(null).islandShape, "notch");
  assert.equal(normalizeSettings({ islandShape: "oval" }).islandShape, "notch");
  assert.equal(normalizeSettings({ islandShape: "pill" }).islandShape, "pill");
  assert.equal(normalizeSettings({ islandShape: "capsule" }).islandShape, CAPSULE_SHAPE_ENABLED ? "capsule" : "notch");
});

test("the notch draws the user's own settings", () => {
  const settings = normalizeSettings({ marginY: 0, collapsedCornerRadius: 12 });
  assert.equal(shapedSettings(settings), settings);
});

test("the capsule floats below the top edge as a full pill", () => {
  const shaped = shapedSettings(capsule({ collapsedHeight: 44, collapsedCornerRadius: 12 }));
  assert.equal(shaped.marginY, CAPSULE_TOP_GAP);
  assert.equal(shaped.collapsedCornerRadius, 22);
  assert.equal(shapedSettings(capsule({ marginY: 30 })).marginY, 30, "a larger saved margin is kept");
});

test("the shape travels with appearance presets", () => {
  assert.equal(withAppearanceFrom(normalizeSettings(null), capsule()).islandShape, "capsule");
});

test("the pill floats like the capsule and keeps the user's selected material", () => {
  const before = { ...normalizeSettings(null), islandShape: "notch", material: "aurora" };
  const pill = withIslandShape(before, "pill");
  assert.equal(pill.material, "aurora", "choosing the pill does not switch the theme");
  assert.equal(isGlass(pill.material), true);
  assert.equal(shapedSettings(pill).marginY, CAPSULE_TOP_GAP);
  assert.equal(shapedSettings(pill).collapsedCornerRadius, pill.collapsedHeight / 2);
  assert.equal(normalizeSettings(pill).material, "aurora", "the theme survives a restart");
  assert.equal(withIslandShape(pill, "notch").material, "aurora", "leaving the pill keeps it too");
});

test("a material picked while on the pill is kept on leaving it", () => {
  const pill = withIslandShape({ ...normalizeSettings(null), islandShape: "notch" }, "pill");
  assert.equal(withIslandShape({ ...pill, material: "graphite" }, "notch").material, "graphite");
  assert.equal(withIslandShape(pill, "pill"), pill, "choosing the same design changes nothing");
});

test("Onyx stays Onyx when the user picked it themselves, on either design", () => {
  const onyx = { ...normalizeSettings(null), islandShape: "notch", material: "onyx" };
  assert.equal(withIslandShape(withIslandShape(onyx, "pill"), "notch").material, "onyx");
});

test("Onyx is black with white text in every scheme, and leaves the saved colours alone", () => {
  const saved = { ...normalizeSettings(null), material: "onyx", islandBackgroundColor: "#AA3366", taskTextColor: "#101010" };
  for (const scheme of ["dark", "light"]) {
    const drawn = resolveSchemeColors(saved, scheme);
    assert.deepEqual([drawn.islandBackgroundColor, drawn.taskTextColor, drawn.tone], ["#000000", "#FFFFFF", "dark"]);
  }
  assert.equal(saved.islandBackgroundColor, "#AA3366");
  assert.equal(resolveSchemeColors({ ...saved, pulseColor: "#FF8800" }, "dark").pulseColor, "#FF8800");
});
