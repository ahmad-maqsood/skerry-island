import { useCallback, useEffect, useState } from "react";
import { loadTodos, TODOS_STORAGE_KEY, type TodoItem } from "../../todos";
import { nextPhase, resetPhase, settle, toggleRunning, type FocusTimer } from "./model";
import { FOCUS_TIMER_KEY, loadFocusTimer, saveFocusTimer } from "./storage";

const TASK_COUNT = 3;
const TICK_MS = 1000;

/** The first few todos still to do; the update reminder is not a todo. */
const openTodos = (todos: TodoItem[]) => todos.filter((todo) => !todo.completed && todo.kind !== "update").slice(0, TASK_COUNT);

/**
 * The widget's timer, the clock that drives it, and the open todos. The island is another window,
 * so changes to the todos and to the timer arrive through storage.
 */
export function useFocus() {
  const [timer, setTimer] = useState(() => settle(loadFocusTimer(), Date.now()));
  const [now, setNow] = useState(Date.now);
  const [tasks, setTasks] = useState(() => openTodos(loadTodos()));

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === FOCUS_TIMER_KEY) setTimer(settle(loadFocusTimer(), Date.now()));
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
      const settled = settle(timer, at);
      if (settled !== timer) {
        saveFocusTimer(settled);
        setTimer(settled);
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [timer]);

  const change = useCallback((make: (current: FocusTimer, at: number) => FocusTimer) => {
    const at = Date.now();
    const next = make(timer, at);
    saveFocusTimer(next);
    setNow(at);
    setTimer(next);
  }, [timer]);

  return {
    timer,
    now,
    tasks,
    toggle: () => change(toggleRunning),
    reset: () => change(resetPhase),
    skip: () => change((current) => nextPhase(current, false)),
  };
}
