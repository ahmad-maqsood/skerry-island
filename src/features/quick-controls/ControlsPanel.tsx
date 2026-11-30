import type { CSSProperties, ReactNode } from "react";
import {
  BatteryCharging, BatteryFull, Bluetooth, BluetoothOff, Leaf, Moon, RadioTower, Sun, Volume1, Volume2, VolumeX, Wifi, WifiOff,
} from "lucide-react";
import { useTranslation } from "../../i18n";
import { ControlTile } from "./ControlTile.tsx";
import { LevelSlider } from "./LevelSlider.tsx";
import { PowerModeBar } from "./PowerModeBar.tsx";
import { MIN_BRIGHTNESS_PERCENT } from "./quickControls.ts";
import { useControlsSettings } from "./useControlsSettings.ts";
import { useDeviceControls } from "./useDeviceControls.ts";
import { useQuickControls } from "./useQuickControls.ts";
import "./ControlsPanel.css";

/**
 * The Controls tab, laid out like an iPhone's control centre: the brightness and volume sliders as tall
 * rounded bars, a grid of tiles for the switches (Wi-Fi, Bluetooth, Hotspot, Night light, Mute, Battery saver)
 * and Windows' power mode as a segmented bar. A control the PC does not have, or that Settings →
 * Controls turned off, is left out.
 */
export function ControlsPanel(): ReactNode {
  const t = useTranslation().controls;
  const { settings } = useControlsSettings();
  const { volume, brightness, changeVolume, changeBrightness } = useQuickControls();
  const { radios, hotspot, nightLight, muted, powerMode, battery, saver, error, toggleRadio, toggleHotspot, toggleBatterySaver, toggleNightLight, toggleMute, choosePowerMode, openSettings } = useDeviceControls();

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume !== null && volume < 50 ? Volume1 : Volume2;
  const state = (on: boolean) => (on ? t.on : t.off);
  const tiles: ReactNode[] = [];

  // A radio the PC does not have reads null once the first read is in; until then its tile waits with "…".
  if (settings.showWifi && radios?.wifi !== null) {
    const on = radios?.wifi === true;
    tiles.push(<ControlTile key="wifi" icon={on || !radios ? Wifi : WifiOff} title={t.wifi} detail={radios ? state(on) : t.loading} tone="blue" on={on} onPress={radios ? () => toggleRadio("wifi") : undefined} />);
  }
  if (settings.showBluetooth && radios?.bluetooth !== null) {
    const on = radios?.bluetooth === true;
    tiles.push(<ControlTile key="bluetooth" icon={on || !radios ? Bluetooth : BluetoothOff} title={t.bluetooth} detail={radios ? state(on) : t.loading} tone="blue" on={on} onPress={radios ? () => toggleRadio("bluetooth") : undefined} />);
  }
  if (settings.showHotspot) {
    // Without a reading (nothing to share, or no support) the tile opens Windows' hotspot page instead.
    const known = typeof hotspot === "boolean";
    const detail = hotspot === undefined ? t.loading : known ? state(hotspot) : t.openSettings;
    tiles.push(<ControlTile key="hotspot" icon={RadioTower} title={t.hotspot} detail={detail} tone="blue" on={hotspot === true} toggles={known} onPress={known ? toggleHotspot : hotspot === null ? () => openSettings("hotspot") : undefined} />);
  }
  if (settings.showNightLight) {
    // Where Windows' record cannot be read or understood, the tile opens the Night light page instead.
    const known = typeof nightLight === "boolean";
    const detail = nightLight === undefined ? t.loading : known ? state(nightLight) : t.openSettings;
    tiles.push(<ControlTile key="nightLight" icon={Moon} title={t.nightLight} detail={detail} tone="amber" on={nightLight === true} toggles={known} onPress={known ? toggleNightLight : nightLight === null ? () => openSettings("nightLight") : undefined} />);
  }
  if (settings.showMute && muted !== null) {
    tiles.push(<ControlTile key="mute" icon={muted ? VolumeX : Volume2} title={t.mute} detail={muted ? t.muted : t.soundOn} tone="neutral" on={muted === true} onPress={typeof muted === "boolean" ? toggleMute : undefined} />);
  }
  if (settings.showBattery && battery?.hasBattery) {
    // On battery the tile switches Battery Saver; plugged in, only Windows can, so it opens that page.
    const canSwitch = saver?.canSwitch === true;
    const power = battery.isCharging ? t.charging : battery.isPluggedIn ? t.pluggedIn : saver?.on ? t.on : t.off;
    tiles.push(<ControlTile key="batterySaver" icon={saver?.on ? Leaf : battery.isCharging ? BatteryCharging : BatteryFull} title={t.batterySaver} detail={`${battery.percent}% · ${power}`} tone={saver?.on ? "amber" : "green"} on={saver?.on === true || battery.isPluggedIn || battery.isCharging} toggles={canSwitch} onPress={canSwitch ? toggleBatterySaver : () => openSettings("batterySaver")} />);
  }

  const sliders = (brightness !== null ? 1 : 0) + (volume !== null ? 1 : 0);
  return (
    <div className="controls-panel" style={{ "--controls-sliders": sliders } as CSSProperties}>
      {brightness !== null && (
        <LevelSlider icon={Sun} label={t.brightness} tone="brightness" value={brightness} min={MIN_BRIGHTNESS_PERCENT} onChange={changeBrightness} />
      )}
      {volume !== null && <LevelSlider icon={VolumeIcon} label={t.volume} tone="volume" value={volume} onChange={changeVolume} />}
      <div className="controls-panel__tiles">{tiles}</div>
      {settings.showPowerMode && powerMode !== null && (
        <div className="controls-panel__power">
          <PowerModeBar value={powerMode ?? null} labels={t.powerModes} ariaLabel={t.powerMode} onChange={choosePowerMode} />
        </div>
      )}
      {error && <p className="controls-panel__error" role="alert">{error}</p>}
    </div>
  );
}
