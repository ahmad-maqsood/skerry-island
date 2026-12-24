/**
 * Readable names for the apps Windows reports as music players. It reports an id, such as
 * `5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App`, `Spotify.exe` or a path to an .exe.
 */

// Checked in order against the lowercased id, so a longer name comes before a shorter one in it.
const KNOWN: readonly (readonly [RegExp, string])[] = [
  // Browsers
  [/msedge|microsoftedge/, "Edge"],
  [/chromium/, "Chromium"],
  [/chrome/, "Chrome"],
  [/firefox/, "Firefox"],
  [/librewolf/, "LibreWolf"],
  [/waterfox/, "Waterfox"],
  [/floorp/, "Floorp"],
  [/vivaldi/, "Vivaldi"],
  [/brave/, "Brave"],
  [/opera/, "Opera"],
  [/thebrowsercompany\.arc|^arc(\.exe)?$/, "Arc"],
  [/^zen(\.exe)?$|zen[ _-]?browser/, "Zen"],
  [/yandex/, "Yandex"],
  // Music
  [/spotify/, "Spotify"],
  [/applemusic|apple\.music|music\.ui/, "Apple Music"],
  [/itunes/, "iTunes"],
  [/youtube[ ._-]?music|ytmdesktop/, "YouTube Music"],
  [/amazon.*music/, "Amazon Music"],
  [/tidal/, "TIDAL"],
  [/deezer/, "Deezer"],
  [/soundcloud/, "SoundCloud"],
  [/pandora/, "Pandora"],
  [/audible/, "Audible"],
  [/musicbee/, "MusicBee"],
  [/metrolist/, "Metrolist"],
  [/^cider(\.exe)?$|\.cider_/, "Cider"],
  [/foobar/, "foobar2000"],
  [/aimp/, "AIMP"],
  [/winamp/, "Winamp"],
  [/qqmusic/, "QQ Music"],
  [/cloudmusic|netease/, "NetEase Cloud Music"],
  // Video and media players
  [/netflix/, "Netflix"],
  [/primevideo|amazonvideo/, "Prime Video"],
  [/disney\.37853fc22b2ce|disneyplus|disney\+/, "Disney+"],
  [/appletv/, "Apple TV"],
  [/hulu/, "Hulu"],
  [/crunchyroll/, "Crunchyroll"],
  [/twitch/, "Twitch"],
  [/tiktok/, "TikTok"],
  [/vlc/, "VLC"],
  [/potplayer/, "PotPlayer"],
  [/mpc-(hc|be)/, "MPC"],
  [/^mpv(\.exe)?$/, "mpv"],
  [/kodi/, "Kodi"],
  [/plex/, "Plex"],
  [/jellyfin/, "Jellyfin"],
  [/stremio/, "Stremio"],
  [/zunemusic/, "Media Player"],
  [/zunevideo/, "Movies & TV"],
  // Chat, meetings and other apps that report media
  [/whatsapp/, "WhatsApp"],
  [/telegram/, "Telegram"],
  [/discord/, "Discord"],
  [/slack/, "Slack"],
  [/msteams|microsoftteams|^teams(\.exe)?$|ms-teams/, "Microsoft Teams"],
  [/skype/, "Skype"],
  [/^zoom(\.exe)?$|zoom\.us/, "Zoom"],
  [/facebook\.317180b0bb486|messenger/, "Messenger"],
  [/instagram/, "Instagram"],
  [/facebook/, "Facebook"],
  [/screensketch|snippingtool/, "Snipping Tool"],
  [/windows\.photos/, "Photos"],
  [/clipchamp/, "Clipchamp"],
  [/gamingapp|xboxapp/, "Xbox"],
  [/steam/, "Steam"],
  [/obs64|^obs(\.exe)?$/, "OBS Studio"],
];

/** Firefox's id is a 16-digit hex hash of its install (e.g. `308046B0AF4A39CB`). */
const FIREFOX_HASH = /^[0-9a-f]{16}$/i;

/** The last part of a path, so that a folder's name never decides the app's. */
const baseName = (id: string) => id.split(/[\\/]/).pop() || id;

/** The known app behind `id`, or null. */
export function knownPlayerName(id: string): string | null {
  const name = baseName(id).toLowerCase();
  const match = KNOWN.find(([pattern]) => pattern.test(name));
  if (match) return match[1];
  return FIREFOX_HASH.test(name) ? "Firefox" : null;
}

/**
 * A readable name for a packaged app that is not in the list:
 * `1234ABCD.SomePlayer_x1y2z3!App` reads as "Some Player". Null for any other kind of id.
 */
export function packagedAppName(id: string): string | null {
  const family = /^([^!\\/]+)_[a-z0-9]{13}(![^\\/]*)?$/i.exec(id)?.[1];
  const last = family?.split(".").pop();
  return last ? last.replace(/([a-z0-9])([A-Z])/g, "$1 $2") : null;
}

/** A readable name for a plain `.exe` id that is not in the list: `C:\Tools\foobar2000.exe` reads "Foobar2000". */
export function exeAppName(id: string): string | null {
  const stem = /^(.+)\.exe$/i.exec(baseName(id))?.[1];
  return stem ? stem.charAt(0).toUpperCase() + stem.slice(1) : null;
}
