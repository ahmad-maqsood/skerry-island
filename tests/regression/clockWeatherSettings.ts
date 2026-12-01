import { act } from "react";
import { TRANSLATIONS } from "../../src/i18n";
import { CLOCK_WEATHER_KEY } from "../../src/features/weather/storage";
import { PIXEL_CAT_KEY } from "../../src/features/pixel-cat/storage";

export async function checkClockWeatherSettings(locale: "en", check: (value: unknown, label: string) => void) {
  const t = TRANSLATIONS[locale].settings.plugins.clockWeather;
  const saved = () => JSON.parse(localStorage.getItem(CLOCK_WEATHER_KEY) ?? "{}");
  const savedCat = () => JSON.parse(localStorage.getItem(PIXEL_CAT_KEY) ?? "{}");
  const toggle = (title: string) => [...document.querySelectorAll<HTMLElement>(".settings-row")]
    .find(row => row.querySelector(".settings-row__title")?.textContent === title)!
    .querySelector<HTMLInputElement>("[role=switch]")!;
  const type = async (value: string) => act(async () => {
    const input = document.querySelector<HTMLInputElement>(`input[aria-label='${t.city}']`)!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const search = async (value: string) => {
    await type(value);
    await act(async () => document.querySelector<HTMLInputElement>(`input[aria-label='${t.city}']`)!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
  };

  localStorage.removeItem(CLOCK_WEATHER_KEY);
  localStorage.removeItem(PIXEL_CAT_KEY);
  check(saved().showClock !== false, "Clock is on by default");
  const showClockToggle = toggle(t.showClock);
  check(showClockToggle.checked, "Clock toggle is checked by default");

  await act(async () => showClockToggle.click());
  check(!saved().showClock, "Time switch saved independently");

  // The cat takes the time's place: switching one on switches the other off.
  const catToggle = toggle(TRANSLATIONS[locale].pixelCat.show);
  await act(async () => catToggle.click());
  check(savedCat().enabled === true && saved().showClock === false, "Pixel cat on keeps the time off");
  await act(async () => toggle(t.showClock).click());
  check(saved().showClock === true && savedCat().enabled === false, "Time on turns the pixel cat off");
  await act(async () => toggle(TRANSLATIONS[locale].pixelCat.show).click());
  check(savedCat().enabled === true && saved().showClock === false, "Pixel cat on turns the time off");
  await act(async () => toggle(TRANSLATIONS[locale].pixelCat.show).click());
  check(savedCat().enabled === false && saved().showClock === false, "Pixel cat off leaves the time as it was");

  // The dog can take the bar instead of the cat: the two switch each other off, and the dog moves the time too.
  const barDogTitle = TRANSLATIONS[locale].pixelCat.showBarDog;
  await act(async () => toggle(TRANSLATIONS[locale].pixelCat.show).click());
  check(savedCat().enabled === true && savedCat().barDog !== true, "Bar cat on, the bar dog off");
  await act(async () => toggle(barDogTitle).click());
  check(savedCat().barDog === true && savedCat().enabled === false && saved().showClock === false, "Bar dog on turns the bar cat and the time off");
  await act(async () => toggle(TRANSLATIONS[locale].pixelCat.show).click());
  check(savedCat().enabled === true && savedCat().barDog === false, "Bar cat on turns the bar dog off");
  await act(async () => toggle(barDogTitle).click());
  await act(async () => toggle(t.showClock).click());
  check(saved().showClock === true && savedCat().barDog === false && savedCat().enabled === false, "Time on turns the bar dog off");
  await act(async () => toggle(t.showClock).click());

  // The cat in the open island has a switch of its own: on by default, and it moves neither the
  // time nor the bar's cat, nor do they move it.
  const expandedTitle = TRANSLATIONS[locale].pixelCat.showExpanded;
  check(toggle(expandedTitle).checked && savedCat().expanded !== false, "Pixel cat in the open island is on by default");
  await act(async () => toggle(expandedTitle).click());
  check(savedCat().expanded === false && savedCat().enabled === false && saved().showClock === false, "Open-island cat off leaves the bar's cat and the time alone");
  await act(async () => toggle(TRANSLATIONS[locale].pixelCat.show).click());
  check(savedCat().enabled === true && savedCat().expanded === false && saved().showClock === false, "Bar cat on does not switch the open-island cat back on");
  await act(async () => toggle(t.showClock).click());
  check(saved().showClock === true && savedCat().enabled === false && savedCat().expanded === false, "Time on leaves the open-island cat as it was");
  await act(async () => toggle(expandedTitle).click());
  check(savedCat().expanded === true && savedCat().enabled === false && saved().showClock === true, "Open-island cat works with the time shown on the bar");
  await act(async () => toggle(t.showClock).click());
  check(saved().showClock === false && savedCat().expanded === true, "Time off leaves the open-island cat on");

  const showWeatherToggle = toggle(t.showWeather);
  check(!saved().showWeather, "Weather is off by default");

  await act(async () => showWeatherToggle.click());
  check(saved().showWeather, "Weather switch toggles on");

  await search("Beijing");
  const result = document.querySelector<HTMLButtonElement>(".clock-weather-settings__cities button")!;
  check(result?.textContent?.includes("Beijing"), "City search displays selectable results");
  await act(async () => result.click());
  check(saved().location?.latitude === 39.9 && saved().location?.longitude === 116.4
    && !document.querySelector(".clock-weather-settings__cities"), "Selected city saves name and coordinates");

  await search("empty");
  check(document.querySelector("[role=status]")?.textContent === t.noCities, "Empty city results show feedback");
  await search("offline");
  check(document.querySelector("[role=status]")?.textContent === t.searchFailed, "City search failure allows in-place retry");
}
