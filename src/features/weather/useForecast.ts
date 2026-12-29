import { useCallback, useEffect, useState } from "react";
import { getWeatherForecast } from "./api";
import type { WeatherForecast } from "./forecast";
import { weatherRetryDelay, WEATHER_REFRESH_MS, type WeatherLocation } from "./model";

/** The last forecast per place, kept while the app runs so reopening the tab shows it at once. */
const cache = new Map<string, WeatherForecast>();

/**
 * The forecast for `location`, fetched only while the tab is open (`active`) and refreshed like the
 * collapsed island's weather. `failed` is set while the latest request has not succeeded.
 */
export function useForecast(location: WeatherLocation | null, active: boolean) {
  const key = location ? `${location.latitude}/${location.longitude}` : "";
  const latitude = location?.latitude;
  const longitude = location?.longitude;
  const [state, setState] = useState<{ key: string; forecast: WeatherForecast | null; failed: boolean }>(
    () => ({ key, forecast: cache.get(key) ?? null, failed: false }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active || latitude === undefined || longitude === undefined) return;
    let stopped = false;
    let timer = 0;
    let failures = 0;
    const load = async () => {
      const known = cache.get(key);
      const age = known ? Date.now() - known.fetchedAt : Infinity;
      if (age < WEATHER_REFRESH_MS) {
        setState({ key, forecast: known!, failed: false });
        timer = window.setTimeout(() => { void load(); }, WEATHER_REFRESH_MS - age);
        return;
      }
      setState({ key, forecast: known ?? null, failed: false });
      try {
        const forecast = await getWeatherForecast(latitude, longitude);
        cache.set(key, forecast);
        if (stopped) return;
        failures = 0;
        setState({ key, forecast, failed: false });
        timer = window.setTimeout(() => { void load(); }, WEATHER_REFRESH_MS);
      } catch {
        if (stopped) return;
        failures += 1;
        setState({ key, forecast: known ?? null, failed: true });
        timer = window.setTimeout(() => { void load(); }, weatherRetryDelay(failures));
      }
    };
    void load();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [active, key, latitude, longitude, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  // Just after the city changes the state still holds the old one's forecast.
  const current = state.key === key ? state : { forecast: cache.get(key) ?? null, failed: false };
  return { forecast: current.forecast, failed: current.failed, retry };
}
