export type ControlsText = {
  /** The tab's name. */
  title: string;
  volume: string;
  brightness: string;
  /** Each tile's name. The battery tile shows its percentage on the page instead. */
  tiles: {
    wifi: string;
    bluetooth: string;
    nightLight: string;
    batterySaver: string;
    mute: string;
    battery: string;
    keepAwake: string;
    darkMode: string;
    micMute: string;
    screenshot: string;
    screenOff: string;
    lock: string;
    music: string;
    doNotDisturb: string;
    alwaysDisplay: string;
  };
  /** The music tile: its buttons and the line under its name. */
  musicTile: {
    previous: string;
    next: string;
    play: string;
    pause: string;
    /** Under the tile's name while nothing is playing. */
    idle: string;
  };
  /** The tiles that can switch themselves off (Do not disturb, Stay awake). */
  duration: {
    choose: (name: string) => string;
    length: (minutes: number) => string;
    left: (minutes: number) => string;
    untilOff: string;
  };
  on: string;
  off: string;
  muted: string;
  soundOn: string;
  micOn: string;
  /** Under Battery saver while plugged in: Windows only lets it be switched on battery power. */
  onBatteryOnly: string;
  /** The lines under the one-press tiles. */
  screenshotHint: string;
  screenOffHint: string;
  lockHint: string;
  charging: string;
  pluggedIn: string;
  onBattery: string;
  powerMode: string;
  powerModes: { efficiency: string; balanced: string; performance: string };
  /** The lowest power mode's name on a PC without a battery. */
  efficiencyWithoutBattery: string;
  /** The dots beside the tiles that turn their pages. */
  tilePage: (page: number, count: number) => string;
  /** Shown while a switch has not been read yet. */
  loading: string;
  editor: {
    /** The button on the page that opens the editor. */
    open: string;
    title: string;
    reset: string;
    done: string;
    shown: string;
    noneShown: string;
    /** Over the tiles that start another page. */
    page: (page: number) => string;
    more: string;
    move: (name: string) => string;
    add: (name: string) => string;
    remove: (name: string) => string;
  };
  networks: {
    back: string;
    bluetoothTitle: string;
    /** The small arrow on the Bluetooth tile. */
    expand: (name: string) => string;
    refresh: string;
    turnOn: string;
    bluetoothOff: string;
    connected: string;
    saved: string;
    connecting: string;
    forget: string;
    myDevices: string;
    noPaired: string;
    nearby: string;
    searching: string;
    noNearby: string;
    pair: string;
    pairing: string;
    pairNote: string;
  };
};

export const en: ControlsText = {
  title: "Controls",
  volume: "Volume",
  brightness: "Brightness",
  tiles: {
    wifi: "Wi-Fi",
    bluetooth: "Bluetooth",
    nightLight: "Night light",
    batterySaver: "Battery saver",
    mute: "Mute",
    battery: "Battery",
    keepAwake: "Stay awake",
    darkMode: "Dark mode",
    micMute: "Mic mute",
    screenshot: "Screenshot",
    screenOff: "Screen off",
    lock: "Lock",
    music: "Music",
    doNotDisturb: "Do not disturb",
    alwaysDisplay: "Always display",
  },
  musicTile: {
    previous: "Previous song",
    next: "Next song",
    play: "Play",
    pause: "Pause",
    idle: "Nothing playing",
  },
  duration: {
    choose: (name) => `Choose how long ${name} stays on`,
    length: (minutes) => (minutes % 60 === 0 ? `${minutes / 60} ${minutes === 60 ? "hour" : "hours"}` : `${minutes} minutes`),
    left: (minutes) => `${minutes} min left`,
    untilOff: "Until I turn it off",
  },
  on: "On",
  off: "Off",
  muted: "Muted",
  soundOn: "Sound on",
  micOn: "Mic on",
  onBatteryOnly: "On battery only",
  screenshotHint: "Snip",
  screenOffHint: "Display only",
  lockHint: "Lock PC",
  charging: "Charging",
  pluggedIn: "Plugged in",
  onBattery: "On battery",
  powerMode: "Power mode",
  powerModes: { efficiency: "Battery", balanced: "Balanced", performance: "Performance" },
  efficiencyWithoutBattery: "Efficiency",
  tilePage: (page, count) => `Controls page ${page} of ${count}`,
  loading: "…",
  editor: {
    open: "Edit controls",
    title: "Edit controls",
    reset: "Reset",
    done: "Done",
    shown: "On your island. Drag to reorder.",
    noneShown: "No tiles on your island. Add some below.",
    page: (page) => `Page ${page}`,
    more: "More controls",
    move: (name) => `Move ${name}, with the arrow keys or by dragging`,
    add: (name) => `Add ${name}`,
    remove: (name) => `Remove ${name}`,
  },
  networks: {
    back: "Back to controls",
    bluetoothTitle: "Bluetooth",
    expand: (name) => `Choose a ${name} device`,
    refresh: "Search again",
    turnOn: "Turn on",
    bluetoothOff: "Bluetooth is off",
    connected: "Connected",
    saved: "Saved",
    connecting: "Connecting…",
    forget: "Forget",
    myDevices: "My devices",
    noPaired: "No paired devices",
    nearby: "Nearby",
    searching: "Searching…",
    noNearby: "Nothing new found. Put the device in pairing mode and search again.",
    pair: "Pair",
    pairing: "Pairing…",
    pairNote: "Windows may ask you to confirm a code.",
  },
};
