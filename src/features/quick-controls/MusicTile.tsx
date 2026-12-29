import type { ReactNode } from "react";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useTranslation } from "../../i18n";
import "./ControlTile.css";
import "./MusicTile.css";

/** What the music tile shows and does; the island fills it from its media state. */
export type MusicControl = {
  playing: boolean;
  /** The song's title, when there is one. */
  title: string | null;
  canPrevious: boolean;
  canNext: boolean;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
};

/**
 * The Controls tab's music tile: previous, play / pause and next as three round buttons where the
 * other tiles have their icon, with the name and the song beside them. It is as big as any other tile.
 */
export function MusicTile({ playing, title, canPrevious, canNext, onPlayPause, onNext, onPrevious }: MusicControl): ReactNode {
  const t = useTranslation().controls;
  const PlayIcon = playing ? Pause : Play;
  return (
    <div className="control-tile control-tile--neutral music-tile">
      <span className="music-tile__buttons">
        <button className="music-tile__button" type="button" aria-label={t.musicTile.previous} disabled={!canPrevious} onClick={onPrevious}>
          <SkipBack size={11} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
        </button>
        <button className="music-tile__button music-tile__button--main" type="button" aria-label={playing ? t.musicTile.pause : t.musicTile.play} onClick={onPlayPause}>
          <PlayIcon size={12} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
        </button>
        <button className="music-tile__button" type="button" aria-label={t.musicTile.next} disabled={!canNext} onClick={onNext}>
          <SkipForward size={11} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />
        </button>
      </span>
      <span className="control-tile__text">
        <span className="control-tile__title">{t.tiles.music}</span>
        <span className="control-tile__detail">{title ?? t.musicTile.idle}</span>
      </span>
    </div>
  );
}
