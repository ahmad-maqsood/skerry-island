import { useEffect, useState } from "react";
import { loadSettings } from "../../features/appearance/storage";
import { NowPlaying } from "../../features/media";
import { WidgetCard } from "../../features/widgets";
import { useTranslation } from "../../i18n";

/** The now playing widget: the media feature on a widget card, with the island's lyrics settings. */
export function NowPlayingWidget() {
  const text = useTranslation().settings.widgets;
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    const reload = () => setSettings(loadSettings());
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, []);

  return (
    <WidgetCard title={text.nowPlaying}>
      <NowPlaying lyricsSettings={settings} />
    </WidgetCard>
  );
}
