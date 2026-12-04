import { useCallback, useEffect, useState } from "react";
import { loadTodos, TODOS_STORAGE_KEY, type TodoItem } from "../../todos";
import { nextPhase, resetPhase, roundJustEnded, sameTimer, settle, toggleRunning, type FocusLengths, type FocusTimer } from "./model";
import { playRoundEnd } from "./sound";
import { FOCUS_LENGTHS_KEY, FOCUS_TIMER_KEY, loadFocusLengths, loadFocusTimer, saveFocusTimer } from "./storage";
import { useFocusLengths } from "./useFocusLengths";

const TASK_COUNT = 3;
const TICK_MS = 1000;

const settleSaved = (timer: FocusTimer, at: number) => settle(timer, at, loadFocusLengths());

/** The first few todos still to do; the update reminder is not a todo. */
const openTodos = (todos: TodoItem[]) => todos.filter((todo) => !todo.completed && todo.kind !== "update").slice(0, TASK_COUNT);

/**
 * The widget's timer, the clock that drives it, and the open todos. The island is another window,
 * so changes to the todos and to the timer arrive through storage.
 */
export function useFocus() {
  const [timer, setTimer] = useState(() => settleSaved(loadFocusTimer(), Date.now()));
  const [lengths, saveLengths] = useFocusLengths();
  const [now, setNow] = useState(Date.now);
  const [tasks, setTasks] = useState(() => openTodos(loadTodos()));

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === FOCUS_TIMER_KEY || event.key === FOCUS_LENGTHS_KEY) setTimer(settleSaved(loadFocusTimer(), Date.now()));
      if (event.key === null || event.key === TODOS_STORAGE_KEY) setTasks(openTodos(loadTodos()));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      // What is saved is the truth: another window may have changed the timer since the last read.
      const stored = loadFocusTimer(timer);
      const settled = settleSaved(stored, at);
      if (settled !== stored) saveFocusTimer(settled);
      if (roundJustEnded(stored, settled, at)) playRoundEnd();
      if (!sameTimer(settled, timer)) setTimer(settled);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [timer]);

  const change = useCallback((make: (current: FocusTimer, at: number) => FocusTimer) => {
    const at = Date.now();
    // Built on what is saved, not on this window's copy, so a change made elsewhere is not undone.
    const next = make(settleSaved(loadFocusTimer(timer), at), at);
    saveFocusTimer(next);
    setNow(at);
    setTimer(next);
  }, [timer]);

  return {
    timer,
    now,
    tasks,
    lengths,
    setLengths: (next: FocusLengths) => {
      saveLengths(next);
      // Loading applies the new lengths to a stopped round.
      change((current) => current);
    },
    toggle: () => change(toggleRunning),
    reset: () => change((current) => resetPhase(current, loadFocusLengths())),
    skip: () => change((current) => nextPhase(current, false, loadFocusLengths())),
  };
}
