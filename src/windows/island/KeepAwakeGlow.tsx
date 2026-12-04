import { useKeepAwakeOn } from "../../features/quick-controls";
import "./KeepAwakeGlow.css";

/** The lit edge that says Stay awake is on. It follows the island's shape in every state. */
export function KeepAwakeGlow() {
  return useKeepAwakeOn() ? <span className="island__awake-glow" aria-hidden="true" /> : null;
}
