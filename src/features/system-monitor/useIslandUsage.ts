import { useEffect, useState } from "react";
import { getIslandUsage, type IslandUsage } from "./api";

const POLL_MS = 2000;

/** The island's own memory and CPU, read every 2 seconds for as long as the caller is mounted. */
export function useIslandUsage() {
  const [usage, setUsage] = useState<IslandUsage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    const read = () => {
      getIslandUsage()
        .then((value) => { if (!disposed) { setUsage(value); setFailed(false); } })
        .catch(() => { if (!disposed) setFailed(true); });
    };
    read();
    const timer = window.setInterval(read, POLL_MS);
    return () => { disposed = true; window.clearInterval(timer); };
  }, []);

  return { usage, failed };
}
