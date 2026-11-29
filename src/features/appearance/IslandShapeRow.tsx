import { useEffect } from "react";
import { SettingsChoice } from "../../components/settings/SettingsChoice";
import { SettingsRow } from "../../components/settings/SettingsRow";
import { useTranslation } from "../../i18n";
import { CAPSULE_SHAPE_ENABLED, withIslandShape } from "./islandShape";
import { PillNotice } from "./PillNotice";
import type { IslandSettings, IslandShape } from "./types";
import { dismissPillNotice, showPillNotice, usePillNotice } from "./usePillNotice";
import { usePillExtras } from "./usePillExtras";

type Props = {
  settings: IslandSettings;
  onSettingsChange: (settings: IslandSettings) => void;
};

/** The island's design: the notch or the phone-style pill, which brings its Onyx theme with it. */
export function IslandShapeRow({ settings, onSettingsChange }: Props) {
  const text = useTranslation().settings.appearance;
  const shapes: IslandShape[] = CAPSULE_SHAPE_ENABLED ? ["notch", "pill", "capsule"] : ["notch", "pill"];
  const { apply, restore } = usePillExtras();
  const turnedOff = usePillNotice();
  // The pop-up belongs to this page: leaving it takes it away.
  useEffect(() => dismissPillNotice, []);
  const choose = (shape: IslandShape) => {
    if (shape === settings.islandShape) return;
    const result = apply(withIslandShape(settings, shape), settings.islandShape);
    if (shape === "pill") showPillNotice(result.turnedOff);
    else dismissPillNotice();
    onSettingsChange(result.settings);
  };
  const undo = () => {
    onSettingsChange(restore(settings, turnedOff));
    dismissPillNotice();
  };
  return (
    <>
      <SettingsRow
        title={text.islandShape}
        description={text.islandShapeHint}
        control={
          <SettingsChoice<IslandShape>
            value={settings.islandShape}
            options={shapes.map((value) => ({ value, label: text.islandShapes[value] }))}
            ariaLabel={text.islandShape}
            onChange={choose}
          />
        }
      />
      {turnedOff.length > 0 && <PillNotice turnedOff={turnedOff} onUndo={undo} onDismiss={dismissPillNotice} />}
    </>
  );
}
