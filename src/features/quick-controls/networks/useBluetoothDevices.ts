import { useCallback, useEffect, useRef, useState } from "react";
import {
  connectBluetoothDevice, forgetBluetoothDevice, listPairedBluetoothDevices, pairBluetoothDevice, scanNearbyBluetoothDevices,
} from "./api.ts";
import { sortBluetooth, unpairedNearby } from "./networkModel.ts";
import type { BluetoothDeviceEntry } from "./types.ts";

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The paired devices and the ones nearby for the Bluetooth flyout. The paired list is read at once and
 * after every change; the search for new devices takes a few seconds and runs when the flyout opens
 * and when asked. `busy` is the device being paired or connected.
 */
export function useBluetoothDevices(enabled: boolean) {
  const [paired, setPaired] = useState<BluetoothDeviceEntry[]>([]);
  const [nearby, setNearby] = useState<BluetoothDeviceEntry[]>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const readPaired = useCallback(async () => {
    try {
      const found = await listPairedBluetoothDevices();
      if (alive.current) setPaired(sortBluetooth(found));
    } catch (reason) {
      if (alive.current) setError(messageOf(reason));
    }
  }, []);

  const search = useCallback(async () => {
    setSearching(true);
    try {
      const found = await scanNearbyBluetoothDevices();
      if (alive.current) setNearby(found);
    } catch (reason) {
      if (alive.current) setError(messageOf(reason));
    } finally {
      if (alive.current) setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void readPaired();
    void search();
  }, [enabled, readPaired, search]);

  const change = useCallback(async (id: string, run: () => Promise<void>) => {
    setBusy(id);
    setError(null);
    try {
      await run();
    } catch (reason) {
      if (alive.current) setError(messageOf(reason));
    } finally {
      if (alive.current) setBusy(null);
    }
    await readPaired();
    if (alive.current) setNearby((list) => list.filter((d) => d.id !== id));
  }, [readPaired]);

  const pair = useCallback((device: BluetoothDeviceEntry) => change(device.id, async () => {
    await pairBluetoothDevice(device.id);
    await connectBluetoothDevice(device.id, device.name);
  }), [change]);
  const connect = useCallback((device: BluetoothDeviceEntry) => change(device.id, () => connectBluetoothDevice(device.id, device.name)), [change]);
  const forget = useCallback((device: BluetoothDeviceEntry) => change(device.id, () => forgetBluetoothDevice(device.id)), [change]);

  return { paired, nearby: unpairedNearby(nearby, paired), searching, busy, error, search, pair, connect, forget };
}
