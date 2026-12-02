import { Pin } from "lucide-react";
import { useTranslation } from "../../i18n";
import type { MediaSessionInfo } from "./api";
import { sourceDisplayName } from "./sourceNames";
import { useSourceNames } from "./useSourceNames";
import "./MusicSourceSwitcher.css";

/**
 * One chip per open player, shown when there are at least two. Clicking a chip makes the island
 * show and control that player whatever the others do; clicking the pinned one again goes back to
 * following them automatically (pickMediaSource).
 */
export function MusicSourceSwitcher({ sources, activeId, pinnedId, onSelect }: {
  sources: MediaSessionInfo[];
  /** The player on show. */
  activeId: string | null;
  /** The player picked here, or null while the island chooses. */
  pinnedId: string | null;
  onSelect: (id: string) => void;
}) {
  const text = useTranslation().music.sources;
  const { names } = useSourceNames();

  return (
    <div className="music-sources-switcher" role="group" aria-label={text.label}>
      {sources.map((source) => {
        const name = sourceDisplayName(names, source.id, source.label);
        const pinned = source.id === pinnedId;
        return (
          <button
            key={source.id}
            className={`music-sources-switcher__chip${source.playing ? " music-sources-switcher__chip--playing" : ""}`}
            type="button"
            aria-pressed={source.id === activeId}
            aria-label={pinned ? text.unpin(name) : text.pin(name, source.playing)}
            title={pinned ? text.unpin(name) : text.pin(name, source.playing)}
            onClick={() => onSelect(source.id)}
          >
            <span className="music-sources-switcher__dot" aria-hidden="true" />
            <span className="music-sources-switcher__name">{name}</span>
            {pinned && <Pin className="music-sources-switcher__pin" size={11} fill="currentColor" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
