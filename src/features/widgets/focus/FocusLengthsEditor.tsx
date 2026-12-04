import { NumberStepper } from "../../../components/NumberStepper";
import { useTranslation } from "../../../i18n";
import { LENGTH_LIMITS, LENGTH_PRESETS, type FocusLengths, type FocusPhase } from "./model";

const PHASES: readonly FocusPhase[] = ["focus", "break"];

/**
 * The widget's own length editor. Widget windows take no keyboard focus, so everything here works
 * by clicking: presets, and steppers that repeat while held. Typing a number is done in Settings.
 */
export function FocusLengthsEditor({ lengths, running, onChange, onDone }: {
  lengths: FocusLengths;
  running: boolean;
  onChange: (lengths: FocusLengths) => void;
  onDone: () => void;
}) {
  const text = useTranslation().settings.widgets;
  const labels = { focus: text.focusPhaseFocus, break: text.focusPhaseBreak };

  return (
    <div className="widget-focus-editor">
      {PHASES.map((phase) => (
        <div className="widget-focus-editor__row" key={phase}>
          <span>{labels[phase]} ({text.focusMinutes})</span>
          <NumberStepper variant="island" ariaLabel={labels[phase]} value={lengths[phase]}
            min={LENGTH_LIMITS[phase].min} max={LENGTH_LIMITS[phase].max}
            onChange={(minutes) => onChange({ ...lengths, [phase]: minutes })} />
        </div>
      ))}
      <div className="widget-focus-editor__actions">
        {LENGTH_PRESETS.map((preset) => (
          <button type="button" key={preset.focus} aria-pressed={preset.focus === lengths.focus && preset.break === lengths.break}
            onClick={() => onChange(preset)}>
            {preset.focus} / {preset.break}
          </button>
        ))}
        <button type="button" className="widget-focus-editor__done" onClick={onDone}>{text.focusDone}</button>
      </div>
      {running && <span className="widget-focus__phase">{text.focusAppliesNext}</span>}
    </div>
  );
}
