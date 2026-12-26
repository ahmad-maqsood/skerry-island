// settings.html: each page's groups (docs/design/settings.md, 2026-11-14 regrouping, 2026-11-18 tidy-up,
// 2026-11-19 appearance: one kind of setting per group, every corner in one; Behavior and Collapsed island pages).
import { act } from "react";

const GROUPS: Record<string, string[]> = {
  general: ["Startup & language", "Island tabs", "Backup & transfer"],
  behavior: ["Opening & closing", "Tuck to the edge", "Tucked appearance", "Position", "Game mode"],
  appearance: ["Theme", "Colors", "Text", "Size", "Corners", "Appearance presets"],
  collapsed: ["On the island", "Island display priority", "Clock & Weather", "Pixel pets", "Privacy"],
  todos: ["Todo list", "Focus timer", "Collapsed island", "Save location"],
  clipboard: ["What's saved", "Display & window", "Storage", "File shelf"],
};

/** Row titles of the group with this title. */
const rowsOf = (panel: HTMLElement, title: string) => {
  const group = [...panel.querySelectorAll<HTMLElement>(".settings-group")].find((item) => item.querySelector(".settings-group__title")?.textContent === title);
  return [...group?.querySelectorAll<HTMLElement>(".settings-row") ?? []];
};
const titles = (rows: HTMLElement[]) => rows.map((row) => row.querySelector(".settings-row__title")?.textContent ?? "");

export async function checkGroups(category: string, panel: HTMLElement, check: (condition: unknown, message: string) => void) {
  const expected = GROUPS[category];
  if (!expected) return;
  const shown = [...panel.querySelectorAll<HTMLElement>(".settings-group__title")].map((title) => title.textContent);
  check(shown.join("|") === expected.join("|"), `${category}: groups in order (${shown.join(" / ")})`);
  if (category === "behavior") {
    check(titles(rowsOf(panel, "Opening & closing")).join() === "Open the island by,Close the open island after,Reopen the last tab,Ctrl + wheel switches pages", "Behavior: opening, auto-collapse and Ctrl + wheel share a group");
    const game = () => rowsOf(panel, "Game mode");
    check(titles(game()).join() === "Hide island in games,Keep the island over,Quiet in full screen,Show notifications in full screen", "Behavior: game mode has its own group, its notifications indented under it");
    check(game()[3]?.classList.contains("settings-row--indent"), "Behavior: game-mode notifications hang indented under game mode");
    const switches = [game()[0], game()[2]].map((row) => row.querySelector<HTMLInputElement>("[role='switch']")!);
    for (const toggle of switches) await act(async () => toggle.click());
    check(game().length === 2, "Behavior: game-mode notifications hide while both game switches are off");
    for (const toggle of switches) await act(async () => toggle.click());
    const tuck = () => rowsOf(panel, "Tuck to the edge");
    check(titles(tuck()).join() === "Show minimize button,Stay tucked until clicked,Tuck to the edge when idle,Stay visible on an empty desktop,Wait before tucking,Stay out while lyrics show,Stay out while a todo is timed"
      && [1, 3, 4, 5, 6].every((index) => tuck()[index]?.classList.contains("settings-row--indent")), "Behavior: the minimize button first, then auto-tuck with the desktop switch, its delay and when not to tuck indented under it");
    check(titles(rowsOf(panel, "Position")).join() === "Distance from top,Back to the default position,Lock island position", "Behavior: the position group keeps its three rows in order");
    const lookRows = () => rowsOf(panel, "Tucked appearance");
    const looks = () => [...panel.querySelectorAll<HTMLButtonElement>("[role='group'][aria-label='Tucked look'] button")];
    check(titles(lookRows()).join() === "Tucked look" && looks().map((button) => button.textContent).join() === "Edge,Line,Hidden" && looks()[1].getAttribute("aria-pressed") === "true",
      "Behavior: the tucked look has its own group, edge, line and hidden, line by default");
    localStorage.removeItem("skerry-panel-preview");
    await act(async () => looks()[1].click());
    check(JSON.parse(localStorage.getItem("skerry-settings")!).tuckStyle === "line"
      && JSON.parse(localStorage.getItem("skerry-panel-preview")!).mode === "tucked", "Choosing even the current tucked look saves it and shows the island tucked");
    await act(async () => looks()[0].click());
    check(titles(lookRows()).join() === "Tucked look,Visible edge" && lookRows()[1].classList.contains("settings-row--indent"), "Behavior: the edge look reveals its height, indented");
    await act(async () => looks()[1].click());
  } else if (category === "collapsed") {
    check(titles(rowsOf(panel, "Pixel pets")).length === 6 && titles(rowsOf(panel, "Privacy")).join() === "Microphone and camera dot", "Collapsed island: the pixel pets (with the dog and who comes when called) and the privacy dot have their own groups");
  } else if (category === "todos") {
    check(titles(rowsOf(panel, "Todo list")).join() === "Move unfinished todos to the next day,Drag to reorder,Visible rows", "Todos: the list options share a group");
    check(titles(rowsOf(panel, "Focus timer")).join() === "Use the focus timer", "Todos: the focus timer has its own group (reminders hidden while it is off)");
  } else if (category === "clipboard") {
    check(titles(rowsOf(panel, "What's saved")).join() === "Pause saving,Save copied images,Most items to keep,Keep history for,Space for saved images", "Clipboard: what is recorded comes first");
    check(titles(rowsOf(panel, "Display & window"))[0] === "Visible rows", "Clipboard: how the list shows is its own group");
  } else if (category === "appearance") {
    check(titles(rowsOf(panel, "Theme")).join() === "Island design,Color scheme,Material,Opacity,Page buttons", "Appearance: the theme holds the design, scheme, material, opacity and page buttons");
    check(titles(rowsOf(panel, "Text")).join() === "Font,Font size", "Appearance: the text group holds the font and its size");
    check(titles(rowsOf(panel, "Corners")).join() === "Open island corners,Collapsed island corners,Corner shape,Top edge curves", "Appearance: every corner setting is in one group");
    const size = () => rowsOf(panel, "Size");
    check(titles(size()).join() === "Collapsed size,Expanded size,Automatic width,Height,Side space", "Appearance: every size is in one group; manual width hidden while automatic");
    const auto = size()[2].querySelector<HTMLInputElement>("[role='switch']")!;
    await act(async () => auto.click());
    const width = size().find((row) => row.querySelector(".settings-row__title")?.textContent === "Width");
    check(width?.classList.contains("settings-row--indent"), "Appearance: the manual width hangs indented under automatic width");
    await act(async () => auto.click());
  }
}
