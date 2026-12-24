import { SettingsRow } from "../../components/settings/SettingsRow";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow";
import { useTranslation } from "../../i18n";
import { useFullscreenApps } from "./fullscreenApps";
import type { IslandSettings } from "./types";

/** Under "Hide island in games": the apps seen full screen, each able to keep the island. */
export function GameExceptionRows({ settings, onSettingsChange }: {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
}) {
  const layout = useTranslation().settings.layout;
  const seen = useFullscreenApps();
  const excepted = settings.gameHideExceptions;
  const apps = [...excepted, ...seen.filter((app) => !excepted.includes(app))];
  return (
    <>
      <SettingsRow indent title={layout.gameExceptions} description={apps.length ? layout.gameExceptionsHint : layout.gameExceptionsEmpty} />
      {apps.map((app) => (
        <SettingsToggleRow
          key={app}
          indent
          title={app}
          checked={excepted.includes(app)}
          onChange={(keep) => onSettingsChange({
            ...settings,
            gameHideExceptions: keep ? [...excepted, app] : excepted.filter((other) => other !== app),
          })}
        />
      ))}
    </>
  );
}
