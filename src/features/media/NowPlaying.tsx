import { Music2, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useTranslation } from "../../i18n";
import { songOffsetKey } from "./lyrics/lrc";
import { loadSongOffsets } from "./lyrics/songOffsets";
import { useLyricClock } from "./lyrics/useLyricClock";
import { useLyrics, type LyricsSettings } from "./lyrics/useLyrics";
import { hasTimeline } from "./trackClock";
import { useWidgetMedia } from "./useWidgetMedia";
import "./NowPlaying.css";

/** Cover, controls and the line being sung, for the desktop widget. */
export function NowPlaying({ lyricsSettings }: { lyricsSettings: LyricsSettings & { lyricsOffsetMs: number } }) {
  const text = useTranslation().settings.widgets;
  const { state, run } = useWidgetMedia();
  const { lines: found } = useLyrics(state, lyricsSettings);
  // Without a position from the player there is no telling which line is being sung.
  const lines = hasTimeline(state) ? found : null;
  const key = lines ? songOffsetKey(state) : null;
  const offsetMs = lyricsSettings.lyricsOffsetMs + (key ? loadSongOffsets()[key] ?? 0 : 0);
  const { index } = useLyricClock(lines, state, offsetMs);
  const line = lines && index >= 0 ? lines[index]?.text : "";
  const playing = state.playbackStatus === "playing";

  if (!state.title) return <p className="widget-playing__empty">{text.nowPlayingEmpty}</p>;

  return (
    <>
      <div className="widget-playing__song">
        <div className="widget-playing__cover">
          {state.thumbnail ? <img src={state.thumbnail} alt="" draggable={false} /> : <Music2 size={22} aria-hidden="true" />}
        </div>
        <div className="widget-playing__names">
          <div className="widget-playing__title">{state.title}</div>
          <div className="widget-playing__artist">{state.artist}</div>
        </div>
      </div>
      <div className="widget-playing__lyric">{line}</div>
      <div className="widget-playing__controls">
        <button type="button" aria-label={text.previousTrack} disabled={!state.canPrevious} onClick={() => run("media_previous")}>
          <SkipBack size={16} aria-hidden="true" />
        </button>
        <button type="button" aria-label={text.playPause} onClick={() => run("media_play_pause")}>
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
        <button type="button" aria-label={text.nextTrack} disabled={!state.canNext} onClick={() => run("media_next")}>
          <SkipForward size={16} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
