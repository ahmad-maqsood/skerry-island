import type { ReactNode } from "react";
import { Bluetooth, BluetoothConnected, LoaderCircle } from "lucide-react";
import { useTranslation } from "../../../i18n";
import { FlyoutFrame } from "./FlyoutFrame.tsx";
import type { BluetoothDeviceEntry } from "./types.ts";
import { useBluetoothDevices } from "./useBluetoothDevices.ts";

/** The Bluetooth flyout: paired devices to connect, and a search for new ones to pair. */
export function BluetoothFlyout({ radioOn, onTurnOn, onBack }: {
  /** `undefined` while the switch has not been read. */
  radioOn: boolean | null | undefined;
  onTurnOn: () => void;
  onBack: () => void;
}): ReactNode {
  const text = useTranslation().controls.networks;
  const { paired, nearby, searching, busy, error, search, pair, connect, forget } = useBluetoothDevices(radioOn === true);

  const row = (device: BluetoothDeviceEntry, isPaired: boolean) => {
    const working = busy === device.id;
    const status = working ? (isPaired ? text.connecting : text.pairing) : device.connected ? text.connected : isPaired ? text.saved : text.pair;
    const Icon = device.connected ? BluetoothConnected : Bluetooth;
    return (
      <li key={device.id} className={`network-flyout__item${device.connected ? " network-flyout__item--on" : ""}`}>
        <div className="network-flyout__row">
          <button
            className="network-flyout__main"
            type="button"
            disabled={busy !== null || device.connected}
            aria-label={`${device.name}, ${status}`}
            onClick={() => void (isPaired ? connect(device) : pair(device))}
          >
            <span className="network-flyout__glyph" aria-hidden="true">
              {working ? <LoaderCircle className="network-flyout__spin" size={15} strokeWidth={2.2} /> : <Icon size={15} strokeWidth={2.2} />}
            </span>
            <span className="network-flyout__name">{device.name}</span>
            <span className="network-flyout__status">{status}</span>
          </button>
          {isPaired && (
            <button className="network-flyout__small" type="button" disabled={busy !== null} onClick={() => void forget(device)}>{text.forget}</button>
          )}
        </div>
      </li>
    );
  };

  return (
    <FlyoutFrame title={text.bluetoothTitle} busy={searching} onBack={onBack} onRefresh={() => void search()}>
      {radioOn === false ? (
        <div className="network-flyout__empty">
          <p>{text.bluetoothOff}</p>
          <button className="network-flyout__pill" type="button" onClick={onTurnOn}>{text.turnOn}</button>
        </div>
      ) : (
        <>
          <p className="network-flyout__section">{text.myDevices}</p>
          <ul className="network-flyout__list">
            {paired.length === 0 ? <li className="network-flyout__note">{text.noPaired}</li> : paired.map((d) => row(d, true))}
          </ul>
          <p className="network-flyout__section">{text.nearby}</p>
          <ul className="network-flyout__list">
            {nearby.length === 0 && <li className="network-flyout__note">{searching ? text.searching : text.noNearby}</li>}
            {nearby.map((d) => row(d, false))}
          </ul>
          {nearby.length > 0 && <p className="network-flyout__hint network-flyout__hint--pad">{text.pairNote}</p>}
        </>
      )}
      {error && <p className="network-flyout__error" role="alert">{error}</p>}
    </FlyoutFrame>
  );
}
