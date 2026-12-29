import assert from "node:assert/strict";
import test from "node:test";
import { hourLabel, rangeBar, timeLabel, upcomingHours, usableForecast, weekdayLabel } from "../../src/features/weather/forecast.ts";
import { formatTemperature, formatWind, normalizeClockWeatherSettings } from "../../src/features/weather/model.ts";

const HOUR = 3_600_000;
// Tuesday 2026-12-29, 20:05 UTC: already Wednesday, 01:05, five hours ahead.
const late = Date.UTC(2026, 11, 29, 20, 5);
const ahead = 5 * 3600;

test("hours, times and weekdays are read on the place's clock, not the PC's", () => {
  assert.equal(hourLabel(late, ahead, "24h"), "01:00");
  assert.equal(hourLabel(late, ahead, "12h"), "1 AM");
  assert.equal(hourLabel(late, 0, "12h"), "8 PM");
  assert.equal(timeLabel(late, ahead, "24h"), "01:05");
  assert.equal(timeLabel(late, 0, "12h"), "8:05 PM");
  assert.equal(weekdayLabel(late, 0), "Tue");
  assert.equal(weekdayLabel(late, ahead), "Wed");
});

test("the hours strip starts at the hour now running and stops at the count", () => {
  const hours = [0, 1, 2, 3, 4].map((index) => ({ time: index * HOUR, temperature: index, code: 0, rainChance: null, isDay: true }));
  assert.deepEqual(upcomingHours(hours, HOUR + 1, 2).map((hour) => hour.time), [HOUR, 2 * HOUR]);
  assert.deepEqual(upcomingHours(hours, 2 * HOUR, 9).map((hour) => hour.time), [2 * HOUR, 3 * HOUR, 4 * HOUR]);
  assert.deepEqual(upcomingHours(hours, 10 * HOUR, 8), []);
});

test("each day's bar sits on the scale of all the days and stays inside its track", () => {
  const day = (low, high) => ({ time: 0, code: 0, low, high, rainChance: null, sunrise: null, sunset: null });
  const days = [day(0, 10), day(10, 20), day(20, 20)];
  assert.deepEqual(rangeBar(days[0], days), { left: 0, width: 50 });
  assert.deepEqual(rangeBar(days[1], days), { left: 50, width: 50 });
  // A day with no spread still shows, pulled back from the end.
  assert.deepEqual(rangeBar(days[2], days), { left: 92, width: 8 });
  assert.deepEqual(rangeBar(day(5, 5), [day(5, 5)]), { left: 0, width: 8 });
});

test("an old forecast is not shown, and a day that has ended is dropped", () => {
  const days = [{ time: 0 }, { time: 24 * HOUR }];
  const forecast = { fetchedAt: 23 * HOUR, days };
  assert.equal(usableForecast(forecast, 23 * HOUR).days.length, 2);
  assert.deepEqual(usableForecast(forecast, 25 * HOUR).days, [days[1]]);
  assert.equal(usableForecast(forecast, 26 * HOUR + 1), null);
  assert.equal(usableForecast(null, 0), null);
});

test("readings are converted for Fahrenheit and mph only when shown", () => {
  assert.equal(formatTemperature(0, "fahrenheit"), "32°");
  assert.equal(formatTemperature(-40, "fahrenheit"), "-40°");
  assert.equal(formatTemperature(21.4), "21°");
  assert.equal(formatWind(16.09344, "mph"), "10 mph");
  assert.equal(formatWind(7.6), "8 km/h");
  const unknown = normalizeClockWeatherSettings({ temperatureUnit: "kelvin", windUnit: "knots" });
  assert.equal(unknown.temperatureUnit, "celsius");
  assert.equal(unknown.windUnit, "kmh");
});
