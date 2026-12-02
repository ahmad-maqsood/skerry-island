import { useEffect, useState } from "react";

/** The CSS family the user's own copy of Anurati is registered under (ClockWidget.css). */
const FAMILY = "Skerry Installed Anurati";

/**
 * Whether Anurati, the typeface of the Mond desktop skin, is installed on this computer. It is free
 * for personal use only, so Skerry does not ship it: the weekday is drawn with the user's own copy
 * when there is one, and with the built-in lettering (glyphs.ts) otherwise. Looked up when the
 * widget starts.
 */
export function useInstalledWeekdayFont() {
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof FontFace === "undefined") return;
    let cancelled = false;
    // local() reads only installed fonts, matched by full or PostScript name; it rejects when absent.
    new FontFace(FAMILY, 'local("Anurati"), local("Anurati Regular"), local("Anurati-Regular")')
      .load()
      .then((face) => {
        if (cancelled) return;
        document.fonts.add(face);
        setInstalled(true);
      })
      .catch(() => { /* Not installed: the built-in lettering stays. */ });
    return () => { cancelled = true; };
  }, []);

  return installed;
}
