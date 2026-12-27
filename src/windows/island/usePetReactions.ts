import { useEffect, useRef } from "react";
import { lowBattery, reactPets, setPetsSleepy, type usePixelCat } from "../../features/pixel-cat";
import { getBatteryStatus } from "../../features/system-monitor/api";
import { chargerChange } from "../../features/system-monitor/chargerPopup";
import type { TodoItem } from "../../features/todos/types";

/** How often the battery is looked at; the native check is a single cheap power-status call. */
const BATTERY_POLL_MS = 5000;

type PetSettings = ReturnType<typeof usePixelCat>["settings"];

/**
 * Tells the pets what happened: a todo finished, the charger plugged in, the battery running low.
 * Apart from the charger pop-up, so the pets react with that switched off. With no pet switched on
 * nothing is polled.
 */
export function usePetReactions(todos: readonly TodoItem[], settings: PetSettings) {
  const anyPet = settings.enabled || settings.barDog || settings.expanded || settings.dog;

  // The todos still open at the last look: one of them done now was just finished.
  const openRef = useRef<ReadonlySet<string> | null>(null);
  useEffect(() => {
    const before = openRef.current;
    openRef.current = new Set(todos.filter((todo) => !todo.completed).map((todo) => todo.id));
    if (anyPet && before && todos.some((todo) => todo.completed && before.has(todo.id))) reactPets("cheer");
  }, [anyPet, todos]);

  useEffect(() => {
    if (!anyPet) return;
    let cancelled = false;
    let plugged: boolean | undefined;
    const check = () => {
      getBatteryStatus()
        .then((battery) => {
          if (cancelled || !battery?.hasBattery) return;
          const change = chargerChange(plugged, battery.isPluggedIn);
          plugged = battery.isPluggedIn;
          setPetsSleepy(lowBattery(battery));
          if (change === "plugged") reactPets("charger");
        })
        .catch(() => { /* Outside the desktop app, or unreadable: try again next time. */ });
    };
    check();
    const timer = window.setInterval(check, BATTERY_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      setPetsSleepy(false);
    };
  }, [anyPet]);
}
