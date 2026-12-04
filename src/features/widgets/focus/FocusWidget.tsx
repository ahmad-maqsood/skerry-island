import { Pause, Pencil, Play, RotateCcw, SkipForward } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "../../../i18n";
import { WidgetCard } from "../WidgetCard";
import { FocusLengthsEditor } from "./FocusLengthsEditor";
import { formatClock, progressOf, remainingAt } from "./model";
import { useFocus } from "./useFocus";
import "./Focus.css";

const RADIUS = 34;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** A focus timer with the first open todos beside it. The todos are read, never changed, here. */
export function FocusWidget() {
  const text = useTranslation().settings.widgets;
  const { timer, now, tasks, lengths, setLengths, toggle, reset, skip } = useFocus();
  const [editing, setEditing] = useState(false);
  const phaseLabel = timer.phase === "focus" ? text.focusPhaseFocus : text.focusPhaseBreak;

  return (
    <WidgetCard title={text.focus}>
      {editing ? (
        <FocusLengthsEditor lengths={lengths} running={timer.running} onChange={setLengths} onDone={() => setEditing(false)} />
      ) : (
      <div className="widget-focus">
        <div className="widget-focus__timer">
          <div className="widget-focus__ring" data-phase={timer.phase}>
            <svg viewBox="0 0 80 80" aria-hidden="true">
              <circle className="widget-focus__track" cx="40" cy="40" r={RADIUS} />
              <circle
                className="widget-focus__progress"
                cx="40"
                cy="40"
                r={RADIUS}
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - progressOf(timer, now))}
              />
            </svg>
            <button type="button" className="widget-focus__time" title={text.focusEdit}
              aria-label={`${phaseLabel} ${formatClock(remainingAt(timer, now))}. ${text.focusEdit}`} onClick={() => setEditing(true)}>
              <span role="timer">{formatClock(remainingAt(timer, now))}</span>
              <Pencil size={10} aria-hidden="true" />
            </button>
          </div>
          <div className="widget-focus__controls">
            <button type="button" aria-label={timer.running ? text.focusPause : text.focusStart} onClick={toggle}>
              {timer.running ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button type="button" aria-label={text.focusReset} onClick={reset}>
              <RotateCcw size={15} />
            </button>
            <button type="button" aria-label={text.focusSkip} onClick={skip}>
              <SkipForward size={15} />
            </button>
          </div>
          <span className="widget-focus__phase">{phaseLabel} · {text.focusRounds(timer.rounds)}</span>
        </div>
        {tasks.length === 0 ? (
          <p className="widget-focus__empty">{text.focusNoTasks}</p>
        ) : (
          <ol className="widget-focus__tasks">
            {tasks.map((todo) => <li key={todo.id}>{todo.title}</li>)}
          </ol>
        )}
      </div>
      )}
    </WidgetCard>
  );
}
