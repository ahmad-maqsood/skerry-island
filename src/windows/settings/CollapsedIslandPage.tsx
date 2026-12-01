import { CollapsedIslandSection } from "../../features/appearance/CollapsedIslandSection";
import { CollapsedLayoutEditor } from "../../features/appearance/CollapsedLayoutEditor";
import type { IslandSettings } from "../../features/appearance/types";
import { ClockWeatherSettingsGroup, setClockWeatherSettings, useClockWeather } from "../../features/weather";
import { PixelCatSettingsGroup, setPixelCatSettings, usePixelCat } from "../../features/pixel-cat";
import { PrivacySettingsGroup } from "./PrivacySettingsGroup";
import { useAppearanceRows } from "./useAppearanceRows";

/**
 * Settings → Collapsed island (docs/design/settings.md): everything about what the collapsed island
 * shows: where each item sits; which text comes first; the clock and weather; the pixel cats; and
 * the microphone and camera dot.
 */
export function CollapsedIslandPage({
  settings,
  onSettingsChange,
}: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
}) {
  const rows = useAppearanceRows(settings, onSettingsChange);
  // The cat or the dog walks where the time would be, so switching one on switches the other off.
  const clockWeather = useClockWeather().settings;
  const pixelCat = usePixelCat().settings;
  return (
    <>
      <CollapsedLayoutEditor {...rows} />
      <CollapsedIslandSection {...rows} />
      <ClockWeatherSettingsGroup onClockShown={() => setPixelCatSettings({ ...pixelCat, enabled: false, barDog: false })} />
      <PixelCatSettingsGroup onShown={() => setClockWeatherSettings({ ...clockWeather, showClock: false })} />
      <PrivacySettingsGroup />
    </>
  );
}
