import "./MusicEqualizer.css";

/**
 * Four small bars that bounce while music plays and settle low when it stops, in the song's
 * accent: the "now playing" mark at the top right of the music page. Pure CSS, so it costs no
 * renders while a song plays. With Windows animations off it keeps bouncing unless
 * `stillWithSystem` holds it still.
 */
export function MusicEqualizer({ playing, stillWithSystem = false }: { playing: boolean; stillWithSystem?: boolean }) {
  return (
    <span className={`music-equalizer${playing ? " music-equalizer--playing" : ""}${stillWithSystem ? " music-equalizer--still" : ""}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}
