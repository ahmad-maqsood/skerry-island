import { useState, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff, Lock, LoaderCircle, Wifi, WifiHigh, WifiLow, WifiZero, type LucideIcon } from "lucide-react";
import { useTranslation } from "../../../i18n";
import { openLocationSettings } from "./api.ts";
import { FlyoutFrame } from "./FlyoutFrame.tsx";
import { isValidWifiPassword, signalBars, wifiAction } from "./networkModel.ts";
import type { WifiNetwork } from "./types.ts";
import { useWifiNetworks } from "./useWifiNetworks.ts";

const BAR_ICONS: Record<1 | 2 | 3 | 4, LucideIcon> = { 1: WifiZero, 2: WifiLow, 3: WifiHigh, 4: Wifi };

/** The Wi-Fi flyout: networks in range, one press to connect, a password box for a new protected one. */
export function WifiFlyout({ radioOn, onTurnOn, onBack }: {
  /** `undefined` while the switch has not been read. */
  radioOn: boolean | null | undefined;
  onTurnOn: () => void;
  onBack: () => void;
}): ReactNode {
  const text = useTranslation().controls.networks;
  const { networks, scanning, busy, error, needsLocation, refresh, connect, disconnect, forget } = useWifiNetworks(radioOn === true);
  // The network a password is being typed for, or one that only Windows can join.
  const [picked, setPicked] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);

  const press = async (network: WifiNetwork) => {
    const action = wifiAction(network);
    if (network.connected) return;
    if (action === "connect") {
      setPicked(null);
      await connect(network.ssid, null);
      return;
    }
    setPicked(picked === network.ssid ? null : network.ssid);
    setPassword("");
    setShown(false);
  };

  const submit = async (event: FormEvent, network: WifiNetwork) => {
    event.preventDefault();
    if (!isValidWifiPassword(password)) return;
    if (await connect(network.ssid, password)) setPicked(null);
    setPassword("");
  };

  return (
    <FlyoutFrame title={text.wifiTitle} busy={scanning} onBack={onBack} onRefresh={() => void refresh(true)}>
      {radioOn === false ? (
        <div className="network-flyout__empty">
          <p>{text.wifiOff}</p>
          <button className="network-flyout__pill" type="button" onClick={onTurnOn}>{text.turnOn}</button>
        </div>
      ) : needsLocation ? (
        <div className="network-flyout__empty">
          <p>{text.locationNeeded}</p>
          <button className="network-flyout__pill" type="button" onClick={() => void openLocationSettings()}>{text.openLocationSettings}</button>
        </div>
      ) : (
        <ul className="network-flyout__list">
          {networks.length === 0 && <li className="network-flyout__note">{scanning ? text.scanning : text.noNetworks}</li>}
          {networks.map((network) => {
            const Icon = BAR_ICONS[signalBars(network.signal)];
            const working = busy === network.ssid;
            const asking = picked === network.ssid;
            const status = working ? text.connecting : network.connected ? text.connected : network.known ? text.saved : network.security === "open" ? text.open : text.secured;
            return (
              <li key={network.ssid} className={`network-flyout__item${network.connected ? " network-flyout__item--on" : ""}`}>
                <div className="network-flyout__row">
                  <button
                    className="network-flyout__main"
                    type="button"
                    disabled={busy !== null || network.connected}
                    aria-label={`${network.ssid}, ${status}, ${text.signal(signalBars(network.signal))}`}
                    aria-expanded={wifiAction(network) === "connect" ? undefined : asking}
                    onClick={() => void press(network)}
                  >
                    <span className="network-flyout__glyph" aria-hidden="true">
                      {working ? <LoaderCircle className="network-flyout__spin" size={15} strokeWidth={2.2} /> : <Icon size={15} strokeWidth={2.2} />}
                    </span>
                    <span className="network-flyout__name">{network.ssid}</span>
                    {network.security !== "open" && <Lock className="network-flyout__lock" size={11} strokeWidth={2.4} aria-hidden="true" />}
                    <span className="network-flyout__status">{status}</span>
                  </button>
                  {(network.connected || network.known) && (
                    <button
                      className="network-flyout__small"
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void (network.connected ? disconnect(network.ssid) : forget(network.ssid))}
                    >
                      {network.connected ? text.disconnect : text.forget}
                    </button>
                  )}
                </div>
                {asking && network.security === "personal" && (
                  <form className="network-flyout__form" onSubmit={(event) => void submit(event, network)}>
                    <div className="network-flyout__field">
                      <input
                        className="network-flyout__input"
                        type={shown ? "text" : "password"}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder={text.password}
                        aria-label={text.password}
                        autoComplete="off"
                        autoFocus
                        spellCheck={false}
                      />
                      <button className="network-flyout__eye" type="button" onClick={() => setShown(!shown)} aria-label={shown ? text.hidePassword : text.showPassword}>
                        {shown ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                      </button>
                    </div>
                    <button className="network-flyout__pill" type="submit" disabled={!isValidWifiPassword(password) || busy !== null}>{text.connect}</button>
                    <p className="network-flyout__hint">{text.passwordNote}</p>
                  </form>
                )}
                {asking && network.security !== "personal" && <p className="network-flyout__hint network-flyout__hint--pad">{text.windowsOnly}</p>}
              </li>
            );
          })}
        </ul>
      )}
      {error && <p className="network-flyout__error" role="alert">{error}</p>}
    </FlyoutFrame>
  );
}
