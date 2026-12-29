import { useEffect, useState } from "react";
import { islandSettleDelay } from "../../lib/islandMotion";

/**
 * `active`, but only once the island has all but finished changing shape: work that starts the moment it
 * opens would otherwise share frames with the opening, which shows on a PC saving power.
 * Turns off at once.
 */
export function useSettledActive(active: boolean) {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setSettled(true), islandSettleDelay());
    return () => {
      window.clearTimeout(timer);
      setSettled(false);
    };
  }, [active]);

  return active && settled;
}
