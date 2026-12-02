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
  /** The key of the session on show. */
  activeId: string | null;
  /** The key of the session picked here, or null while the island chooses. */
  pinnedId: string | null;
  onSelect: (id: string) => void;
}) {
  const text = useTranslation().music.sources;
  const { names } = useSourceNames();

  return (
    <div className="music-sources-switcher" role="group" aria-label={text.label}>
      {sources.map((source) => {
        // Two sessions of one app (browser tabs) are told apart by their song.
        const appName = sourceDisplayName(names, source.id, source.label);
        const name = source.title ? `${appName} · ${source.title}` : appName;
        const pinned = source.key === pinnedId;
        return (
          <button
            key={source.key}
            className={`music-sources-switcher__chip${source.playing ? " music-sources-switcher__chip--playing" : ""}`}
            type="button"
            aria-pressed={source.key === activeId}
            aria-label={pinned ? text.unpin(name) : text.pin(name, source.playing)}
            title={pinned ? text.unpin(name) : text.pin(name, source.playing)}
            onClick={() => onSelect(source.key)}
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
