import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS } from "../../src/features/appearance/settingsDefaults.ts";
import { APPEARANCE_SETTING_KEYS } from "../../src/features/appearance/settings.ts";
import { isResettablePage, pageIslandKeys, withPageDefaults } from "../../src/windows/settings/pageDefaults.ts";

const PAGES = ["behavior", "shortcuts", "collapsed", "todos", "music", "translation", "clipboard", "messages", "system", "controls"];

test("the pages with a reset button are the ones with settings of their own", () => {
  for (const page of PAGES) assert.equal(isResettablePage(page), true, page);
  // Appearance has its own reset; the rest hold system choices, installed things or nothing to set.
  for (const page of ["appearance", "general", "advanced", "plugins", "changelog", "about", "constructor"]) {
    assert.equal(isResettablePage(page), false, page);
  }
});

test("every key a page resets is a real island setting", () => {
  for (const page of PAGES) {
    for (const key of pageIslandKeys(page)) {
      assert.ok(key in DEFAULT_SETTINGS, `${page}: ${key}`);
    }
  }
});

test("a reset puts the page's settings back and leaves every other one alone", () => {
  const changed = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(changed)) {
    const value = changed[key];
    if (typeof value === "boolean") changed[key] = !value;
    else if (typeof value === "number") changed[key] = value + 1;
    else if (typeof value === "string") changed[key] = `${value}-changed`;
    else if (Array.isArray(value)) changed[key] = [];
  }

  for (const page of PAGES) {
    const reset = withPageDefaults(changed, page);
    const own = new Set(pageIslandKeys(page));
    for (const key of Object.keys(changed)) {
      const expected = own.has(key) ? DEFAULT_SETTINGS[key] : changed[key];
      assert.deepEqual(reset[key], expected, `${page}: ${key}`);
    }
  }
});

test("a reset hands out copies of the default lists, never the defaults themselves", () => {
  const reset = withPageDefaults({ ...DEFAULT_SETTINGS, collapsedLayout: [], collapsedHidden: ["text"] }, "collapsed");
  assert.deepEqual(reset.collapsedLayout, DEFAULT_SETTINGS.collapsedLayout);
  assert.notEqual(reset.collapsedLayout, DEFAULT_SETTINGS.collapsedLayout);
  reset.collapsedLayout.pop();
  assert.notDeepEqual(reset.collapsedLayout, DEFAULT_SETTINGS.collapsedLayout);
  assert.deepEqual(DEFAULT_SETTINGS.collapsedHidden, []);
});

test("the theme, colours and sizes belong to Appearance: no page but Collapsed's width rows resets them", () => {
  const appearance = new Set(APPEARANCE_SETTING_KEYS);
  const allowed = new Set(["collapsedAutoWidth", "collapsedWidth", "collapsedHeight", "collapsedPadding"]);
  for (const page of PAGES) {
    for (const key of pageIslandKeys(page)) {
      if (appearance.has(key)) assert.ok(page === "collapsed" && allowed.has(key), `${page}: ${key}`);
    }
  }
});
