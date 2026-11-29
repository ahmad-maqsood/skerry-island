import { SettingsChoice } from "../../components/settings/SettingsChoice";
import { SettingsRow } from "../../components/settings/SettingsRow";
import { useTranslation } from "../../i18n";
import { CAPSULE_SHAPE_ENABLED, withIslandShape } from "./islandShape";
import type { IslandSettings, IslandShape } from "./types";

type Props = {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
};

/** The island's design: the notch or the phone-style pill, which brings its Onyx theme with it. */
export function IslandShapeRow({ settings, onSettingsChange }: Props) {
  const text = useTranslation().settings.appearance;
  const shapes: IslandShape[] = CAPSULE_SHAPE_ENABLED ? ["notch", "pill", "capsule"] : ["notch", "pill"];
  return (
    <SettingsRow
      title={text.islandShape}
      description={text.islandShapeHint}
      control={
        <SettingsChoice<IslandShape>
          value={settings.islandShape}
          options={shapes.map((value) => ({ value, label: text.islandShapes[value] }))}
          ariaLabel={text.islandShape}
          onChange={(shape) => onSettingsChange(withIslandShape(settings, shape))}
        />
      }
    />
  );
}
