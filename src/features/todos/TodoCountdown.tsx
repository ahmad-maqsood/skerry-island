import { useEffect, useState } from "react";
import { useTranslation } from "../../i18n";
import { formatTodoCountdown, msToNextTodoSecond, remainingTodoSeconds } from "./timer";
import "./TodoCountdown.css";

/** `warning`: the round is past its reminder, so the time shows red until it ends. */
export function TodoCountdown({ endsAt, warning = false }: { endsAt: number; warning?: boolean }) {
  const t = useTranslation();
  const [seconds, setSeconds] = useState(() => remainingTodoSeconds(endsAt, Date.now()));
  useEffect(() => {
    let timer: number | undefined;
    // Waits for the moment the shown second changes, so it wakes once a second and never drifts.
    const tick = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      setSeconds(remainingTodoSeconds(endsAt, now));
      if (now < endsAt) timer = window.setTimeout(tick, msToNextTodoSecond(endsAt, now));
    };
    tick();
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [endsAt]);
  const text = formatTodoCountdown(seconds);
  return <span className={warning ? "todo-countdown todo-countdown--warning" : "todo-countdown"} role="timer" aria-live="off" aria-label={t.todo.remainingTime(text)}>{text}</span>;
}
