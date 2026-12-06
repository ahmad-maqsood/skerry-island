import { useCallback, useEffect, useRef, useState } from "react";
import { connectWifiNetwork, disconnectWifi, forgetWifiNetwork, listWifiNetworks } from "./api.ts";
import { sortWifi } from "./networkModel.ts";
import type { WifiNetwork } from "./types.ts";

/** How often the list is read again while the flyout is open. */
const REFRESH_MS = 6000;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The networks in range for the Wi-Fi flyout. The list opens with what Windows already knows, then
 * asks the adapter to scan and reads again. `busy` is the network being connected, so one press at a
 * time; a failure is kept as `error` until the next try.
 */
export function useWifiNetworks(enabled: boolean) {
  const [networks, setNetworks] = useState<WifiNetwork[]>([]);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  const working = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const refresh = useCallback(async (rescan: boolean) => {
    if (working.current) return;
    setScanning(true);
    try {
      const found = await listWifiNetworks(rescan);
      if (alive.current) setNetworks(sortWifi(found));
    } catch (reason) {
      if (alive.current) setError(messageOf(reason));
    } finally {
      if (alive.current) setScanning(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void refresh(false).then(() => refresh(true));
    const timer = window.setInterval(() => void refresh(true), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [enabled, refresh]);

  /** Runs one change, keeping the periodic scan out of its way, then reads the list again. */
  const change = useCallback(async (ssid: string, run: () => Promise<void>): Promise<boolean> => {
    working.current = true;
    setBusy(ssid);
    setError(null);
    let done = false;
    try {
      await run();
      done = true;
    } catch (reason) {
      if (alive.current) setError(messageOf(reason));
    } finally {
      working.current = false;
      if (alive.current) setBusy(null);
    }
    await refresh(false);
    return done;
  }, [refresh]);

  const connect = useCallback((ssid: string, password: string | null) => change(ssid, () => connectWifiNetwork(ssid, password)), [change]);
  const disconnect = useCallback((ssid: string) => change(ssid, disconnectWifi), [change]);
  const forget = useCallback((ssid: string) => change(ssid, () => forgetWifiNetwork(ssid)), [change]);

  return { networks, scanning, busy, error, refresh, connect, disconnect, forget };
}
