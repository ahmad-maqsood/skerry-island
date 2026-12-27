import { useEffect, useState } from "react";

/** Whole minutes until `until`, rounded up, kept current; null without an end time. */
export function useMinutesLeft(until: number | null): number | null {
  const [, rerender] = useState(0);
  useEffect(() => {
    if (until === null) return;
    const timer = window.setInterval(() => rerender((count) => count + 1), 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  return until === null ? null : Math.max(1, Math.ceil((until - Date.now()) / 60_000));
}
