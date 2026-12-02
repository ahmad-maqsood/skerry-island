export type MusicDiagnosticsText = {
  title: string;
  dismiss: string;
  details: string;
  update: string;
  empty: string;
  openFailed: string;
  ok: string;
  needsUpdate: string;
  smtcOff: string;
  noTimeline: string;
};

export type MusicText = {
  estimatedProgress: string;
  calibrateLine: (line: string) => string;
  seekLine: (line: string) => string;
  diagnostics: MusicDiagnosticsText;
  /** Settings → Music: lists the programs Windows hears, to find out why a player is missing. */
  soundCheck: {
    title: string;
    rowTitle: string;
    hint: string;
    check: string;
    checking: string;
    none: string;
    unknownProgram: string;
    systemSounds: string;
    detail: (processId: number, active: boolean, level: number) => string;
  };
  sourceRenameHint: string;
  sourceRenameLabel: (name: string) => string;
  playerLabel: string;
  controlFailed: string;
  nothingPlaying: string;
  nothingPlayingHint: string;
  resume: string;
  resumeHint: string;
  lyricsLabel: string;
  lyricsOffset: { label: string; earlier: string; later: string; reset: (seconds: number) => string };
  unknownArtist: string;
  previous: string;
  previousTrack: string;
  play: string;
  pause: string;
  next: string;
  nextTrack: string;
  progress: string;
  openSettings: string;
  waves: { title: string; still: string; stillHint: string };
  sources: { label: string; pin: (name: string, playing: boolean) => string; unpin: (name: string) => string };
};

export const en: MusicText = {
  estimatedProgress: "Progress is estimated. Click a lyric line to recalibrate.",
  calibrateLine: (line) => `Recalibrate progress to: ${line}`,
  seekLine: (line) => `Seek to: ${line}`,
  diagnostics: {
    title: "Player compatibility", dismiss: "Hide", details: "Learn more", update: "Update", empty: "No players detected", openFailed: "Could not open link",
    ok: "Progress sync is working",
    needsUpdate: "Player version is outdated. Lyrics use estimated timing.",
    smtcOff: "Enable system media controls in player settings to sync progress.",
    noTimeline: "This player provides no timeline. Lyrics use estimated timing.",
  },
  soundCheck: {
    title: "What is making sound",
    rowTitle: "List the programs playing now",
    hint: "Play your music and the other sound, then press Check now. Programs with a running stream are listed first.",
    check: "Check now",
    checking: "Checking…",
    none: "Windows lists no program with a sound stream.",
    unknownProgram: "Unknown program",
    systemSounds: "Windows system sounds",
    detail: (processId, active, level) => `${active ? "Playing" : "Idle"} · level ${level}% · process ${processId}`,
  },
  sourceRenameHint: "Type a name under a player to call it that on the music page and in the player order. Clear it to use the original name.",
  sourceRenameLabel: (name) => `Name for ${name}`,
  playerLabel: "Music player",
  controlFailed: "Control failed",
  nothingPlaying: "Nothing playing",
  nothingPlayingHint: "Play a song in any player and it shows up here",
  resume: "Resume",
  resumeHint: "Ask the last player you used to carry on",
  lyricsLabel: "Lyrics",
  lyricsOffset: {
    label: "Lyrics timing for this song",
    earlier: "Lyrics 0.5 s earlier",
    later: "Lyrics 0.5 s later",
    reset: (seconds) => (seconds === 0 ? "Not moved" : `Moved ${Math.abs(seconds)} s ${seconds > 0 ? "later" : "earlier"}; click to reset`),
  },
  unknownArtist: "Unknown artist",
  previous: "Previous",
  previousTrack: "Previous track",
  play: "Play",
  pause: "Pause",
  next: "Next",
  nextTrack: "Next track",
  progress: "Playback progress",
  openSettings: "Lyrics settings",
  waves: {
    title: "Music waves",
    still: "Keep the waves still when Windows animations are off",
    stillHint: "Off, they keep moving whatever Windows is set to.",
  },
  sources: {
    label: "Players",
    pin: (name, playing) => `Stay on ${name} (${playing ? "playing" : "paused"})`,
    unpin: (name) => `Staying on ${name}. Click to switch automatically again`,
  },
};
