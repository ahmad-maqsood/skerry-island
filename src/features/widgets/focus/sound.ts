import roundEndSound from "../../../assets/sounds/thumb-piano/complete.wav";

/** The built-in "timer complete" chime, as the island plays it for a todo timer. */
export function playRoundEnd() {
  const audio = new Audio(roundEndSound);
  audio.volume = 0.7;
  void audio.play().catch((error: unknown) => console.error("Failed to play the focus round sound", error));
}
