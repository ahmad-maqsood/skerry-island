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
    more: string;
    move: (name: string) => string;
    add: (name: string) => string;
    remove: (name: string) => string;
  };
  networks: {
    back: string;
    wifiTitle: string;
    bluetoothTitle: string;
    /** The small arrow on the Wi-Fi and Bluetooth tiles. */
    expand: (name: string) => string;
    refresh: string;
    turnOn: string;
    wifiOff: string;
    bluetoothOff: string;
    scanning: string;
    noNetworks: string;
    /** Windows 11 shows no networks to an app while Location is off. */
    locationNeeded: string;
    openLocationSettings: string;
    connected: string;
    saved: string;
    open: string;
    secured: string;
    connect: string;
    connecting: string;
    disconnect: string;
    forget: string;
    password: string;
    passwordNote: string;
    showPassword: string;
    hidePassword: string;
    windowsOnly: string;
    signal: (bars: number) => string;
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
  loading: "…",
  editor: {
    open: "Edit controls",
    title: "Edit controls",
    reset: "Reset",
    done: "Done",
    shown: "On your island. Drag to reorder.",
    noneShown: "No tiles on your island. Add some below.",
    more: "More controls",
    move: (name) => `Move ${name}, with the arrow keys or by dragging`,
    add: (name) => `Add ${name}`,
    remove: (name) => `Remove ${name}`,
  },
  networks: {
    back: "Back to controls",
    wifiTitle: "Wi-Fi",
    bluetoothTitle: "Bluetooth",
    expand: (name) => `Choose ${name} device or network`,
    refresh: "Search again",
    turnOn: "Turn on",
    wifiOff: "Wi-Fi is off",
    bluetoothOff: "Bluetooth is off",
    scanning: "Searching…",
    noNetworks: "No networks in range",
    locationNeeded: "Windows only lets apps see Wi-Fi networks while Location is on. Turn on Location services and Let desktop apps access your location, then come back.",
    openLocationSettings: "Open location settings",
    connected: "Connected",
    saved: "Saved",
    open: "Open",
    secured: "Secured",
    connect: "Connect",
    connecting: "Connecting…",
    disconnect: "Disconnect",
    forget: "Forget",
    password: "Network password",
    passwordNote: "8 to 63 characters",
    showPassword: "Show password",
    hidePassword: "Hide password",
    windowsOnly: "Needs a work or school sign-in. Connect once from the Windows taskbar.",
    signal: (bars) => `Signal ${bars} of 4`,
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
