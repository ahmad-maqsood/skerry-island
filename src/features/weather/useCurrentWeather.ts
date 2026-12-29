import { useCallback, useSyncExternalStore } from "react";
import { getCurrentWeather } from "./api";
import { WEATHER_MAX_AGE_MS, WEATHER_REFRESH_MS, weatherForLocation, normalizeWeatherCache, weatherRetryDelay, type WeatherCache, type WeatherLocation } from "./model";
import { loadWeatherCache, saveWeatherCache, WEATHER_CACHE_KEY } from "./storage";

function weatherStore(location: WeatherLocation) {
  let value = weatherForLocation(loadWeatherCache(), location);
  let poll = 0;
  let expiry = 0;
  let generation = 0;
  let failures = 0;
  let pending: ReturnType<typeof getCurrentWeather> | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  const expire = () => {
    window.clearTimeout(expiry);
    if (!value) return;
    expiry = window.setTimeout(() => {
      value = null;
      emit();
      wake();
    }, Math.max(1, Math.min(value.observedAt, value.fetchedAt) + WEATHER_MAX_AGE_MS - Date.now() + 1));
  };
  const schedule = (delay: number) => {
    window.clearTimeout(poll);
    poll = window.setTimeout(() => { void refresh(); }, delay);
  };
  const refresh = async () => {
    const token = generation;
    let fresh = false;
    try {
      const request = pending ??= getCurrentWeather(location.latitude, location.longitude);
      const result = await request.finally(() => { if (pending === request) pending = null; });
      if (token !== generation || !listeners.size) return;
      const next = normalizeWeatherCache({ ...result, latitude: location.latitude, longitude: location.longitude });
      if (next && weatherForLocation(next, location)) {
        fresh = true;
        value = next;
        saveWeatherCache(next);
        expire();
        emit();
      }
    } catch {
      // Offline weather is deliberately quiet. A valid previous reading stays until its expiry.
    }
    if (token !== generation || !listeners.size) return;
    failures = fresh ? 0 : failures + 1;
    // A failure is retried soon: waiting a whole refresh period leaves the island without weather.
    schedule(fresh ? WEATHER_REFRESH_MS : weatherRetryDelay(failures));
  };
  // Timers stall while the PC sleeps, so coming back (network, window, cursor) checks the age itself.
  const wake = () => {
    if (!listeners.size || pending) return;
    if (value && !weatherForLocation(value, location)) { value = null; emit(); }
    if (!value || Date.now() - value.fetchedAt >= WEATHER_REFRESH_MS) void refresh();
  };
  // Hovering fires often, so it only asks when no retry is already close.
  const onPointerEnter = () => { if (!failures) wake(); };
  const onOnline = () => { failures = 0; wake(); };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== WEATHER_CACHE_KEY) return;
    const next = weatherForLocation(loadWeatherCache(), location);
    if (next && (!value || next.fetchedAt > value.fetchedAt)) { value = next; expire(); emit(); }
  };
  return {
    snapshot: () => value,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) {
        generation += 1;
        value = weatherForLocation(loadWeatherCache(), location);
        expire();
        failures = 0;
        window.addEventListener("storage", onStorage);
        window.addEventListener("online", onOnline);
        window.addEventListener("focus", wake);
        document.addEventListener("visibilitychange", wake);
        document.documentElement.addEventListener("pointerenter", onPointerEnter);
        const remaining = value ? WEATHER_REFRESH_MS - (Date.now() - value.fetchedAt) : 0;
        if (remaining <= 0) void refresh();
        else schedule(remaining);
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          generation += 1;
          window.clearTimeout(poll);
          window.clearTimeout(expiry);
          window.removeEventListener("storage", onStorage);
          window.removeEventListener("online", onOnline);
          window.removeEventListener("focus", wake);
          document.removeEventListener("visibilitychange", wake);
          document.documentElement.removeEventListener("pointerenter", onPointerEnter);
        }
      };
    },
  };
}
const stores = new Map<string, ReturnType<typeof weatherStore>>();
const none = () => null;
const noSubscription = () => () => {};
/** One request/timer per location in this window, shared by the leaf and low-frequency sizing. */
export function useCurrentWeather(enabled: boolean, location: WeatherLocation | null): WeatherCache | null {
  const key = enabled && location ? `${location.latitude}/${location.longitude}` : "";
  if (key && location && !stores.has(key)) stores.set(key, weatherStore(location));
  const store = stores.get(key);
  const subscribe = useCallback((listener: () => void) => store ? store.subscribe(listener) : noSubscription(), [store]);
  return useSyncExternalStore(subscribe, store?.snapshot ?? none, none);
}
