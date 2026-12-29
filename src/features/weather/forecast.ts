import { isSystem24Hour, WEATHER_MAX_AGE_MS, type ClockHourFormat } from "./model.ts";

export type ForecastHour = { time: number; temperature: number; code: number; rainChance: number | null; isDay: boolean };
export type ForecastDay = {
  time: number; code: number; high: number; low: number; rainChance: number | null; sunrise: number | null; sunset: number | null;
};
export type WeatherForecast = {
  utcOffsetSeconds: number;
  fetchedAt: number;
  current: { temperature: number; feelsLike: number; humidity: number; windKmh: number; code: number; isDay: boolean };
  hours: ForecastHour[];
  days: ForecastDay[];
};

/** A date whose UTC fields read as the clock on the wall at the place. */
function atPlace(time: number, utcOffsetSeconds: number): Date {
  return new Date(time + utcOffsetSeconds * 1000);
}

/** "14:00" or "2 PM", in the place's own time. */
export function hourLabel(time: number, utcOffsetSeconds: number, format: ClockHourFormat): string {
  const hours = atPlace(time, utcOffsetSeconds).getUTCHours();
  if (format === "24h" || (format === "auto" && isSystem24Hour())) return `${String(hours).padStart(2, "0")}:00`;
  return `${hours % 12 || 12} ${hours < 12 ? "AM" : "PM"}`;
}

/** "07:05" or "7:05", for sunrise and sunset. */
export function timeLabel(time: number, utcOffsetSeconds: number, format: ClockHourFormat): string {
  const date = atPlace(time, utcOffsetSeconds);
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const hours = date.getUTCHours();
  if (format === "24h" || (format === "auto" && isSystem24Hour())) return `${String(hours).padStart(2, "0")}:${minutes}`;
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function weekdayLabel(time: number, utcOffsetSeconds: number): string {
  return WEEKDAYS[atPlace(time, utcOffsetSeconds).getUTCDay()] ?? "";
}

/** The hours from the one now running, so a forecast a little old does not start in the past. */
export function upcomingHours(hours: readonly ForecastHour[], now: number, count: number): ForecastHour[] {
  return hours.filter((hour) => hour.time + 3_600_000 > now).slice(0, count);
}

/**
 * The forecast as it may be shown at `now`: nothing once it is too old, and without the days that
 * have ended at the place, so "Today" is never yesterday.
 */
export function usableForecast(forecast: WeatherForecast | null, now: number): WeatherForecast | null {
  if (!forecast || now - forecast.fetchedAt > WEATHER_MAX_AGE_MS) return null;
  const days = forecast.days.filter((day) => day.time + 86_400_000 > now);
  return days.length ? { ...forecast, days } : null;
}

/** Where a day's low-to-high bar sits, in percent of the coldest-to-warmest span of all the days. */
export function rangeBar(day: ForecastDay, days: readonly ForecastDay[]): { left: number; width: number } {
  const coldest = Math.min(...days.map((item) => item.low));
  const warmest = Math.max(...days.map((item) => item.high));
  const span = Math.max(1, warmest - coldest);
  const width = Math.max(8, ((day.high - day.low) / span) * 100);
  return { left: Math.min(100 - width, ((day.low - coldest) / span) * 100), width };
}
