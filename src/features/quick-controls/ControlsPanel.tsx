import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pencil, Sun, Volume1, Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "../../i18n";
import { ControlsEditor } from "./ControlsEditor.tsx";
import { DURATIONS, DurationFlyout, type TimedTileId } from "./DurationFlyout.tsx";
import { resolveTiles, unavailableTiles } from "./controlsLayout.ts";
import { ControlTile } from "./ControlTile.tsx";
import { LevelSlider } from "./LevelSlider.tsx";
import { MusicTile, type MusicControl } from "./MusicTile.tsx";
import { PowerModeBar } from "./PowerModeBar.tsx";
import { TilePages } from "./TilePages.tsx";
import { BluetoothFlyout } from "./networks/BluetoothFlyout.tsx";
import { MIN_BRIGHTNESS_PERCENT } from "./quickControls.ts";
import { tileModel, type AlwaysDisplayControl } from "./tileModels.ts";
import { useContentHeight } from "./useContentHeight.ts";
import { useControlsSettings } from "./useControlsSettings.ts";
import { useDeviceControls } from "./useDeviceControls.ts";
import { useMinutesLeft } from "./useMinutesLeft.ts";
import { useQuickControls } from "./useQuickControls.ts";
import "./ControlsPanel.css";

/** A flyout is never shorter than this, even when the page it replaced was (a few tiles and no sliders). */
const FLYOUT_MIN_HEIGHT = 260;

/**
 * The Controls tab, laid out like an iPhone's control centre: the brightness and volume sliders as tall
 * rounded bars, a grid of tiles for the switches, Windows' power mode as a segmented bar, and the
 * Edit controls button, which swaps the page for the editor (ControlsEditor). A control the PC does
 * not have is left out.
 */
export function ControlsPanel({ active = true, music, alwaysDisplay, onContentHeight, onScreenshot }: {
  /** Off while the island is closed on this tab: the switches are not polled. */
  active?: boolean;
  /** The music tile's state and buttons; without it (music switched off) the tile is not offered. */
  music?: MusicControl;
  /** The "Always display" tile's state and switch. */
  alwaysDisplay?: AlwaysDisplayControl;
  /** Told the height the page needs, so the island can fit its rows. */
  onContentHeight?: (height: number) => void;
  /** Gets the island out of the way, then calls `capture`; without it the capture starts at once. */
  onScreenshot?: (capture: () => void) => void;
}): ReactNode {
  const t = useTranslation().controls;
  const { settings, updateSettings } = useControlsSettings();
  const { volume, brightness, changeVolume, changeBrightness } = useQuickControls();
  const { readings, actions, choosePowerMode, error } = useDeviceControls(active);
  const [editing, setEditing] = useState(false);
  const [flyout, setFlyout] = useState<"bluetooth" | TimedTileId | null>(null);
  const minutesLeft = { doNotDisturb: useMinutesLeft(readings.doNotDisturbUntil), keepAwake: useMinutesLeft(readings.keepAwakeUntil) };
  // Held here, not in the grid: a flyout replaces the grid, and Back should return to the same page.
  const [tilePage, setTilePage] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  useContentHeight(contentRef, onContentHeight);
  // The editor never gets shorter than the page it replaced, or than itself before a change: a
  // shrinking island slips out from under the cursor, and in hover mode then closes and tucks.
  const [heldHeight, setHeldHeight] = useState(0);
  const holdHeight = () => setHeldHeight(contentRef.current?.offsetHeight ?? 0);

  const unavailable = unavailableTiles(readings);
  if (!music) unavailable.add("music");
  if (!alwaysDisplay) unavailable.add("alwaysDisplay");
  const tiles = resolveTiles(settings.tiles, unavailable);
  const VolumeIcon = readings.muted || volume === 0 ? VolumeX : volume !== null && volume < 50 ? Volume1 : Volume2;
  const showBrightness = settings.showBrightness && brightness !== null;
  const showVolume = settings.showVolume && volume !== null;
  const sliders = Number(showBrightness) + Number(showVolume);
  const tileActions: typeof actions = {
    ...actions,
    runAction: (action) => {
      if (action === "screenshot" && onScreenshot) onScreenshot(() => actions.runAction(action));
      else actions.runAction(action);
    },
  };
  // A desktop PC has no battery to name the lowest power mode after.
  const powerModes = readings.battery === null ? { ...t.powerModes, efficiency: t.efficiencyWithoutBattery } : t.powerModes;

  return (
    <div className="controls-scroll">
      <div
        ref={contentRef}
        style={flyout ? { height: Math.max(heldHeight, FLYOUT_MIN_HEIGHT) } : editing ? { minHeight: heldHeight } : undefined}
      >
        {flyout === "bluetooth" ? (
          <BluetoothFlyout radioOn={readings.radios?.bluetooth} onTurnOn={() => actions.toggleRadio("bluetooth")} onBack={() => setFlyout(null)} />
        ) : flyout ? (
          <DurationFlyout
            title={t.tiles[flyout]}
            minutes={DURATIONS[flyout]}
            onPick={(minutes) => {
              (flyout === "doNotDisturb" ? actions.startDoNotDisturb : actions.startKeepAwake)(minutes);
              setFlyout(null);
            }}
            onBack={() => setFlyout(null)}
          />
        ) : editing ? (
          <ControlsEditor
            settings={settings}
            tiles={tiles}
            unavailable={unavailable}
            hasBrightness={brightness !== null}
            hasVolume={volume !== null}
            hasPowerMode={readings.powerMode !== null}
            onChange={(changes) => {
              holdHeight();
              updateSettings(changes);
            }}
            onDone={() => setEditing(false)}
          />
        ) : (
          <div
            className={`controls-panel${sliders > 0 ? " controls-panel--sliders" : ""}`}
            style={{ "--controls-sliders": sliders } as CSSProperties}
          >
            {showBrightness && (
              <LevelSlider icon={Sun} label={t.brightness} tone="brightness" value={brightness} min={MIN_BRIGHTNESS_PERCENT} onChange={changeBrightness} />
            )}
            {showVolume && <LevelSlider icon={VolumeIcon} label={t.volume} tone="volume" value={volume} onChange={changeVolume} />}
            <TilePages
              tiles={tiles}
              page={tilePage}
              onPageChange={setTilePage}
              renderTile={(id) => id === "music" ? (music && <MusicTile key={id} {...music} />) : (
                <ControlTile key={id} {...tileModel(id, readings, tileActions, t, (target) => {
                  holdHeight();
                  setFlyout(target);
                }, alwaysDisplay, minutesLeft)} />
              )}
            />
            {settings.showPowerMode && readings.powerMode !== null && (
              <div className="controls-panel__power">
                <PowerModeBar value={readings.powerMode ?? null} labels={powerModes} ariaLabel={t.powerMode} onChange={choosePowerMode} />
              </div>
            )}
            {error && <p className="controls-panel__error" role="alert">{error}</p>}
            <button className="controls-panel__edit" type="button" onClick={() => {
              holdHeight();
              setEditing(true);
            }}>
              <Pencil size={12} strokeWidth={2} aria-hidden="true" />
              {t.editor.open}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
