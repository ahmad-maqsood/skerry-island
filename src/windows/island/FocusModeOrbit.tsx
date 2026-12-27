import "./FocusModeOrbit.css";

/**
 * A ball with a short tail circling the island's edge while app pop-ups wait: Do not disturb, or a todo
 * round with "Quiet while focusing" on.
 */
export function FocusModeOrbit({ focusing }: { focusing: boolean }) {
  if (!focusing) return null;
  return (
    <span className="island__focus-orbit" aria-hidden="true">
      <span className="island__focus-ball island__focus-ball--tail-far" />
      <span className="island__focus-ball island__focus-ball--tail-near" />
      <span className="island__focus-ball" />
    </span>
  );
}
