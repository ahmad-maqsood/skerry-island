import { useFocusMode } from "../../features/messages/system-notifications/focusModeStore";
import "./FocusModeOrbit.css";

/** A ball with a short tail circling the island's edge while Focus mode is on. */
export function FocusModeOrbit() {
  if (!useFocusMode()) return null;
  return (
    <span className="island__focus-orbit" aria-hidden="true">
      <span className="island__focus-ball island__focus-ball--tail-far" />
      <span className="island__focus-ball island__focus-ball--tail-near" />
      <span className="island__focus-ball" />
    </span>
  );
}
