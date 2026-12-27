import "../../src/styles/tokens.css";
import "../../src/styles/base.css";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { mockIPC } from "@tauri-apps/api/mocks";
import { I18nProvider } from "../../src/i18n";
import { PixelCat, setPixelCatSettings } from "../../src/features/pixel-cat";
import { DOG_POSES } from "../../src/features/pixel-cat/dogSprite";
import { POSES } from "../../src/features/pixel-cat/sprite";

// Switching the bar's cat for the dog (or back) while the pet is in a pose only it has used to throw
// while drawing and blank the whole island: the cat's "groom" is not in the dog's table, nor the
// dog's "sniff" in the cat's. The page waits for such a pose in the real routine, switches, and
// checks the lane is still drawn, fresh, and in a pose of the new pet.

Object.assign(globalThis, { isTauri: true, IS_REACT_ACT_ENVIRONMENT: true });
const KEY = "skerry-pixel-cat";
const original = localStorage.getItem(KEY);
window.addEventListener("beforeunload", () => {
  if (original === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, original);
});
mockIPC(() => null, { shouldMockEvents: true });

const base = { expanded: false, stillWithSystem: false, dog: false, call: "both" as const, white: false };
const root = createRoot(document.getElementById("fixture")!);
const passed: string[] = [];
const check = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
  passed.push(`PASS ${message}`);
};
const lane = () => document.querySelector<HTMLElement>(".pixel-cat");
const pose = () => lane()?.dataset.pose ?? "";
const errors: string[] = [];
window.addEventListener("error", (event) => errors.push(String(event.message)));

async function waitForPose(wanted: string, timeoutMs = 40_000) {
  const until = performance.now() + timeoutMs;
  while (pose() !== wanted) {
    if (performance.now() > until) throw new Error(`The pet never reached "${wanted}" (last pose "${pose()}").`);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
  }
}

try {
  setPixelCatSettings({ ...base, enabled: true, barDog: false });
  await act(async () => root.render(<StrictMode><I18nProvider><PixelCat active /></I18nProvider></StrictMode>));
  check(lane() !== null && !lane()!.classList.contains("pixel-cat--dog"), "The bar starts with the cat");

  await waitForPose("groom");
  check(!(pose() in DOG_POSES), "The cat is in a pose the dog does not have (groom)");
  const catLane = lane();
  await act(async () => setPixelCatSettings({ ...base, enabled: false, barDog: true }));
  check(lane() !== null, "The bar still draws after the cat is switched for the dog");
  check(lane()!.classList.contains("pixel-cat--dog"), "The lane now holds the dog");
  check(lane() !== catLane, "The dog gets a fresh lane, not the cat's");
  check(pose() in DOG_POSES, `The dog is in one of its own poses (${pose()})`);

  await waitForPose("sniff");
  check(!(pose() in POSES), "The dog is in a pose the cat does not have (sniff)");
  await act(async () => setPixelCatSettings({ ...base, enabled: true, barDog: false }));
  check(lane() !== null && !lane()!.classList.contains("pixel-cat--dog"), "The bar draws the cat again after the dog is switched off");
  check(pose() in POSES, `The cat is in one of its own poses (${pose()})`);
  check(errors.length === 0, `No uncaught errors (${errors.join("; ") || "none"})`);

  document.getElementById("results")!.textContent = `${passed.join("\n")}\n\nAll ${passed.length} checks passed.`;
} catch (error) {
  document.getElementById("results")!.textContent = `${passed.join("\n")}\nFAIL ${String(error)}`;
  console.error(error);
}
