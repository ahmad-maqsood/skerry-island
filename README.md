<div align="center">
  <img src="src-tauri/icons/mark.svg" alt="Skerry logo" width="84" height="84">

  <h1>Skerry</h1>

  <p>The modern, lightweight Dynamic Island for Windows.</p>

  <p>
    <a href="https://github.com/ahmad-maqsood/skerry-island/releases/latest">
      <img src="docs/assets/download-github.svg" alt="Download Skerry from GitHub" height="60"></a>
    &nbsp;&nbsp;
    <a href="https://apps.microsoft.com/detail/9MV21HG0T71J?mode=direct">
      <img src="docs/assets/download-microsoft-store.svg" alt="Get Skerry from the Microsoft Store" height="60"></a>
    &nbsp;&nbsp;
    <a href="https://skerry.qd.je/">
      <img src="docs/assets/visit-website.svg" alt="Visit the Skerry website" height="60"></a>
  </p>

  <p>
    <a href="https://github.com/ahmad-maqsood/skerry-island/releases/latest"><img src="https://img.shields.io/github/v/release/ahmad-maqsood/skerry-island?color=0078D4&label=release" alt="Latest Release"></a>
    <a href="https://github.com/ahmad-maqsood/skerry-island/releases"><img src="https://img.shields.io/github/downloads/ahmad-maqsood/skerry-island/total?color=24C8DB" alt="Total Downloads"></a>
    <img src="https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-0078D4" alt="Platform: Windows 10/11">
    <a href="https://tauri.app"><img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2"></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19"></a>
    <a href="https://www.rust-lang.org"><img src="https://img.shields.io/badge/Rust-1.99.1-orange?logo=rust&logoColor=white" alt="Rust 1.99.1"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue.svg" alt="License: GPL-3.0"></a>
    <a href="https://github.com/ahmad-maqsood/skerry-island/actions/workflows/ci.yml"><img src="https://github.com/ahmad-maqsood/skerry-island/actions/workflows/ci.yml/badge.svg" alt="CI Status"></a>
  </p>

  <p>
    <a href="#overview">Overview</a> &bull;
    <a href="#screenshots">Screenshots</a> &bull;
    <a href="#features">Features</a> &bull;
    <a href="#installation">Installation</a> &bull;
    <a href="#getting-started">Getting Started</a> &bull;
    <a href="#privacy-and-permissions">Privacy</a> &bull;
    <a href="#troubleshooting">Troubleshooting</a> &bull;
    <a href="#development">Development</a> &bull;
    <a href="#contributing">Contributing</a>
  </p>
</div>

---

## Overview

Skerry puts a floating island at the top of your Windows desktop. Notifications, music with synced lyrics, clipboard history, to-dos, a file shelf, quick translation, the weather, system controls and PC health share one compact surface that opens on hover or click and tucks away when idle.

| Principle | What it means |
| --- | --- |
| **Lightweight** | A Tauri 2 app with a Rust core, using the WebView2 runtime that Windows already provides. |
| **Local first, no account** | Clipboard history, to-dos, notes and settings are stored on your PC. There is nothing to register for. |
| **Private by design** | No tracking, telemetry or analytics. Skerry goes online only for [its own features](#privacy-and-permissions). |

> **Project origin and modification notice (2026-11-22):** Skerry is a modified version of [Fly Island](https://github.com/flyl1u/fly-island), originally created by **flyl1u** and licensed under GPL-3.0. Skerry has been redesigned and extended, and is maintained as a separate project. It is not an official continuation of, or endorsed by, the upstream project.

---

## Screenshots

<!-- Note: Screenshot assets are captured by hand with `pnpm screenshots` (see docs/SCREENSHOTS.md); the README shows the close crops in docs/assets/readme/. The grid pictures, collapsed ones included, share one shape (1992 x 1440), so pad a new crop to match. -->

### Collapsed Island

<table>
  <tr>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-pixel-cat.png" alt="Collapsed island with a pixel cat walking in place of the time" width="100%"><br><b>Pixel Cat</b>: A small cat lives on the collapsed island in place of the time and plays with your cursor. It is on by default on a fresh install.</td>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-collapsed-music.png" alt="Collapsed island showing the song that is playing" width="100%"><br><b>Glanceable Collapsed Island</b>: Shows the song that is playing while taking minimal screen space.</td>
  </tr>
</table>

### Open Island

<table>
  <tr>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-messages.png" alt="Expanded universal messages panel" width="100%"><br><b>Unified Feed</b>: Incoming toasts show as a one-line preview on the collapsed island; open it for the feed, grouped by application with single-click dismiss actions.</td>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-music.png" alt="Music player with synced lyrics on the island" width="100%"><br><b>Music and Lyrics</b>: WinRT GSMTC playback integration with synchronized line-by-line lyrics from LRCLIB. The playing song's colours light the whole open island.</td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-todos.png" alt="To-dos and focus timer" width="100%"><br><b>Tasks &amp; Focus</b>: Daily checklist with timers and local Markdown sync.</td>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-translation.png" alt="Quick translation page on the island" width="100%"><br><b>Quick Translation</b>: Type or paste text, pick a language, and translate without leaving the island. Keyless MyMemory by default.</td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-weather.png" alt="Weather tab with current conditions, coming days and next hours" width="100%"><br><b>Weather</b>: Current conditions, the next hours and five days for the city you choose.</td>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-system.png" alt="Live system monitor metrics" width="100%"><br><b>System Monitor</b>: Real-time CPU sparkline, memory, disk, and network transfer rates.</td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-controls.png" alt="Controls tab with sliders and tiles" width="100%"><br><b>Controls</b>: Brightness and volume sliders, quick switches nine to a page, and Windows power mode.</td>
    <td width="50%" align="center" valign="top"><img src="docs/assets/readme/screenshot-clipboard.png" alt="Clipboard history page on the island" width="100%"><br><b>Clipboard History</b>: Search what you copied, filter by text, images or files, and keep favourites.</td>
  </tr>
</table>

### Settings and Theme Customization

<p align="center">
  <img src="docs/assets/readme/screenshot-settings.png" alt="Skerry Settings window" width="720"><br><b>Settings Window</b>: Control toggles, behavior, shortcuts, and startup options.
</p>

<p align="center">
  <img src="docs/assets/readme/screenshot-themes.png" alt="Theme customization preview" width="100%"><br><b>Visual Styles</b>: Graphite, Liquid Glass, and Frosted Glass.
</p>

<sub>*Note: All screenshots illustrate fictional demo data in accordance with [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md).*</sub>

---

## Features

### The island

- **Three states:** a collapsed pill for glancing, an open panel for working, and a tucked state at the screen edge.
- **Opening and tucking:** open on hover or click. Skerry can tuck away when idle, stay out on an empty desktop, or stay tucked until you click it.
- **Collapsed island:** choose what it shows, such as the time, weather, CPU use, to-do or file counts, the current song or a pixel pet.
- **Pop-ups:** short notices for copied text, new songs, the charger, Bluetooth, airplane mode, Caps Lock, volume and brightness, each with its own switch.
- **Game mode:** hides the island while a full-screen game, video or slideshow fills its screen. You can set exceptions per app and still allow notifications.
- **Appearance:** pill (default) or notch design; materials including Graphite (default), Midnight, Liquid Glass, Frosted Glass, Aurora, Prism and Onyx; plus colours, fonts, size, corners and saved presets.

### Notifications

- Shows Windows toast notifications from apps such as WhatsApp, Telegram, Outlook, Teams and browsers.
- Previews new messages on the collapsed island and groups the full feed by app.
- Can hide message text, expand long messages or mute individual apps.

### Music and lyrics

- Controls Spotify, Apple Music, browsers and other players through Windows media controls (GSMTC).
- Shows synchronized lyrics from LRCLIB, on the music page or on the collapsed island.
- Lets you pick between open players and set which one takes priority.
- Lights the open island with the colours of the cover art.
- Supports optional global shortcuts for play/pause, previous and next.

### To-dos and focus

- Daily checklist with drag to reorder and optional carry-over of unfinished items.
- Focus timer with reminders, sounds and an optional **Quiet while focusing** mode that holds notifications until the round ends.
- Saves to Markdown files in a folder you choose, with optional two-way sync.

### Clipboard, files and translation

- **Clipboard history:** searchable text, images and file paths, on the island or in its own window.
- **File shelf:** drop files on the island, switch windows, then drag them out. It keeps references and does not copy the files.
- **Quick translation:** MyMemory (default) and Google Translate need no key; OpenAI and OpenAI-compatible endpoints use your own. Press the paste button or `Tab` to paste.

### Weather

- **Weather tab:** current conditions, the next eight hours and five days for a city you choose. Skerry does not detect your location.
- Shows feels-like temperature, humidity, wind, chance of rain and the next sunrise or sunset, in °C or °F and km/h or mph.
- Click the weather on the collapsed island to open the tab. Choose the city and units under **Settings → Collapsed island → Clock & Weather**.

### Controls and system monitor

- **Controls tab:** slim brightness and volume sliders side by side, Windows power mode, and tiles (nine to a page, turned with the mouse wheel or the dots) for Wi-Fi, Bluetooth, Night light, Battery saver, Mute, Mic mute, Do not disturb, Stay awake, Dark mode, Screenshot, Screen off, Lock, battery level and Music. Use **Edit controls** to add, remove and reorder them. Tiles your PC cannot use are left out.
- **Do not disturb and Stay awake** can each switch themselves off after a set time.
- **System monitor:** CPU with a 60-second graph, memory, drives, network speed and connection details.
- **Privacy dot:** shows when an app is using the microphone or camera.

### Pixel pets

A small cat or dog can walk the collapsed island in place of the time, and both can live along the bottom of the open island. They chase your cursor, play, nap and react to the charger, finished to-dos and low battery. Hold `Shift` to call only the dog, or `Ctrl` to call only the cat. A fresh install starts with the cat on the collapsed island; turn the others on under **Settings → Collapsed island → Pixel pets**.

### Widgets and live wallpaper

Both are off by default, under **Settings → Advanced**, and use more memory and CPU while on.

- **Clock widget:** a large weekday, date and time on your desktop, with automatic or custom colour. It uses the Anurati font for the weekday if you have installed it (free for personal use, not bundled).
- **Focus and tasks widget:** a focus and break timer with your next three to-dos.
- **Live wallpaper:** loops your own video behind the desktop icons and pauses when it is hidden, the screen is off or, optionally, on battery. HEVC, AV1 and VP9 may need Microsoft's video extensions. [Sample wallpapers](https://archive.org/details/live-wallpapers_202611) are available.

### Settings, backup and plugins

- Search any setting, and read release notes under **Settings → Changelog**.
- Export and import settings; clipboard history is included only if you choose.
- Plugins add their own island tabs. The repository includes [GitHub](docs/plugins/github.md) and read-only [Calendar](docs/plugins/calendar.md) plugins, and the [Plugin Development Guide](docs/plugins/README.md) explains how to write your own.

---

## Installation

### Requirements

- Windows 10 (version 1809 or newer) or Windows 11, 64-bit
- [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/), included with current Windows

### Choose a source

| | GitHub release | Microsoft Store |
| --- | --- | --- |
| **Get it** | [Latest release](https://github.com/ahmad-maqsood/skerry-island/releases/latest) | [Store listing](https://apps.microsoft.com/detail/9MV21HG0T71J) |
| **Updates** | Inside the app, automatically by default | Handled by the Store |
| **New versions** | Available first | Arrive later |
| **SmartScreen prompt** | Possible | None |

For a GitHub release:

1. Download `Skerry_<version>_x64-setup.exe`, or the `.msi` package for managed deployment.
2. Optionally, compare the file with its checksum in `SHA256SUMS.txt`:
   ```powershell
   Get-FileHash .\Skerry_<version>_x64-setup.exe -Algorithm SHA256
   ```
3. Run it. If Windows SmartScreen appears, choose **More info → Run anyway**. The installers do not carry a commercial code-signing certificate; in-app updates are verified with a minisign signature.

---

## Getting Started

1. Skerry appears at the top centre of your primary monitor. Hover over it to open it.
2. To show notifications, allow notification access in **Windows Settings → Privacy & security → Notifications**.
3. Open **Settings** from the gear on the open island or from the tray icon.
4. To start Skerry with Windows, turn on **Settings → General → Launch at startup**.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Shift + H` | Minimize the island to the top edge, or bring it back |
| `Ctrl + Alt + H` | Hide the island completely, or show it |
| `Ctrl + Shift + W` | Clipboard history |
| `Ctrl + Shift + F` | Quick translation |
| `Ctrl` + mouse wheel | Switch tabs on the open island (off by default) |

Global shortcuts can be changed or switched off under **Settings → Shortcuts**.

### Uninstalling

Remove Skerry from **Windows Settings → Apps → Installed apps**. Export a backup first (**Settings → General**) if you want to keep your settings.

---

## Privacy and Permissions

| Data or access | Use | Where it stays |
| --- | --- | --- |
| Notifications | Shown on the island | Memory only; cleared when Skerry quits |
| Clipboard history | Saved when enabled | App data folder, **unencrypted**; the location can be changed |
| File shelf | Remembers dropped files | App data folder; paths only |
| To-dos and settings | Run the app | Local app storage, plus any Markdown folder you choose |
| API keys | Translation and plugins | Windows Credential Manager |
| Microphone and camera use | Privacy dot | Read from Windows; nothing is recorded |
| Troubleshooting log | Off unless you turn it on | Local file; never sent automatically |

The app data folder is normally `%APPDATA%\com.ahmad-maqsood.skerry`.

### Network requests

| When | Service |
| --- | --- |
| Update checks, changelog, plugin catalog and downloads | GitHub |
| Weather and city search | Open-Meteo, and OpenStreetMap for places it does not list |
| Online lyrics | LRCLIB |
| Translating text | The translation service you selected |
| Installed plugins | GitHub plugin: `api.github.com`; Calendar plugin: the iCal address you provide |

---

## Troubleshooting

| Problem | What to try |
| --- | --- |
| No notifications | Check Windows notification access, and that **Show Windows notifications** is on. Notifications drawn inside an app, such as VS Code's, never reach Windows. |
| The island has disappeared | Press `Ctrl + Alt + H`, or use **Show Island** in the tray menu. Check **Hide island in games** if a full-screen app is open. |
| The island looks stuck | Choose **Reload Island** from the tray menu. |
| It feels slow | Turn off Advanced features. **Settings → Advanced → Optimize memory use** also hides the pets in the open island. |
| A control tile is missing | Your PC may not support it. Night light and Do not disturb also rely on undocumented Windows interfaces that an update can change. |

Still stuck? Turn on **Record a log** under **Settings → About → Troubleshooting**, repeat the problem, then [open an issue](https://github.com/ahmad-maqsood/skerry-island/issues) with your Windows and Skerry versions. Review the log before attaching it, as it may contain personal details.

---

## Development

### Prerequisites

| Tool | Version |
| --- | --- |
| Node.js | 22 LTS or 26 (CI uses 26) |
| pnpm | 11.x |
| Rust | 1.99.1, pinned in `rust-toolchain.toml` |
| Visual Studio | 2022 Build Tools with the C++ workload |
| WebView2 | System runtime |

### Build and test

```powershell
git clone https://github.com/ahmad-maqsood/skerry-island.git
cd skerry-island
pnpm install
pnpm tauri dev      # run with hot reload
```

| Command | Purpose |
| --- | --- |
| `pnpm check` | Type checks, lint, file size limits and unit tests |
| `pnpm build` | Type check and build the frontend |
| `pnpm test:regression` | Browser regression pages (needs Chrome) |
| `cargo test --manifest-path src-tauri/Cargo.toml` | Rust tests |
| `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | Rust lints |
| `cargo test --manifest-path plugins/Cargo.toml --workspace` | Plugin tests |
| `pnpm tauri build` | NSIS and MSI packages |
| `pnpm screenshots` | Refresh the README screenshots |

### Architecture

Skerry is built using Tauri 2, combining a React 19 frontend with a modular Rust desktop core interacting directly with Windows Win32 and WinRT APIs.

```mermaid
flowchart TD
  subgraph Frontend ["React 19 Frontend (TypeScript + Vite)"]
    IslandView["Main Island Window (Collapsed / Expanded / Tucked)"]
    ClipView["Clipboard Window (?window=clipboard)"]
    TransView["Translation Window (?window=translation)"]
    SettingsView["Settings Window (?window=settings)"]
    WidgetViews["Desktop Widgets (?window=widget-*)"]
  end

  subgraph IPC ["Tauri 2 IPC Layer"]
    Commands["Typed Native Commands"]
    Events["Bidirectional Event Bus"]
  end

  subgraph Backend ["Rust 2021 Backend (src-tauri)"]
    NotifService["Notification Service (WinRT)"]
    MediaService["Media & Lyrics Controller"]
    ClipService["Clipboard History Store"]
    ShelfService["File Shelf Service"]
    IslandService["Island Window Service (geometry, glass capture)"]
    UpdaterService["Signed Update Validator"]
  end

  subgraph WindowsOS ["Windows Operating System APIs"]
    WinRTToast["WinRT UserNotificationListener"]
    WinRTGSMTC["WinRT Media Transport (GSMTC)"]
    Win32DWM["Win32 Desktop Duplication & DWM (glass blur, title bar)"]
    GitHubReleases["GitHub Releases (latest.json)"]
    WinCred["Windows Credential Manager"]
    HistoryFile["Local History File (clipboard-history.json)"]
  end

  IslandView --> Commands
  ClipView --> Commands
  TransView --> Commands
  SettingsView --> Commands
  WidgetViews --> Commands

  Commands --> Backend
  Backend --> Events
  Events --> Frontend

  NotifService --> WinRTToast
  MediaService --> WinRTGSMTC
  ClipService --> HistoryFile
  IslandService --> Win32DWM
  UpdaterService --> GitHubReleases
```

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite 8, Lucide icons |
| Desktop shell | Tauri 2 (updater, opener, single instance) |
| Native backend | Rust 2021 with the `windows` crate (Win32 and WinRT) |

<details>
<summary><b>Project structure</b></summary>

```text
.
├── src/                      # React 19 frontend codebase (rules in src/AGENTS.md)
│   ├── components/           # Reusable UI widgets and settings rows
│   ├── features/             # Domain modules (todos, media, clipboard, file-shelf, messages, system-monitor, plugins, ...)
│   ├── windows/              # One directory per window: island, settings, clipboard, translation, widgets
│   ├── i18n/                 # UI strings, organised by section
│   └── styles/               # Design tokens, base styles, fonts
├── src-tauri/                # Rust desktop backend (rules in src-tauri/AGENTS.md)
│   ├── src/                  # Native commands, background services, and system APIs
│   │   ├── island/           # Main window geometry, tucking, glass capture, click-through
│   │   ├── system/           # Startup, updater, todo Markdown sync, fullscreen detection
│   │   ├── system_notifications/ # Generic WinRT toast notification listener
│   │   ├── plugin_host/      # Plugin API v1 host (manifest, protocol, packages, processes)
│   │   └── win32/            # The only place with unsafe Win32 / COM code
│   ├── capabilities/         # Tauri security permission definitions
│   └── tauri.conf.json       # App configuration, window descriptors, and updater endpoint
├── plugins/                  # Example plugin crates and the plugin SDK (separate Cargo workspace)
├── scripts/                  # Release automation, size checks, screenshots, and regression runner
├── tests/                    # Unit tests, script tests, browser regression pages, screenshot scenes
├── docs/                     # Architecture, design notes, updater/release guide, plugin guide, screenshot shot list
├── website/                  # Project website, deployed to GitHub Pages
├── licenses/                 # Licence texts of bundled fonts
├── .github/workflows/        # CI, audit, release, screenshots, Store package and website workflows
├── release-features.json     # Release feature flags shared by the frontend and Rust
├── AGENTS.md / DESIGN.md     # Contributor and AI-agent rules; confirmed UI design conventions
├── SECURITY.md               # Vulnerability reporting process
├── NOTICE.md                 # Open source attribution and credits
└── LICENSE                   # GNU General Public License v3.0
```

</details>

### CI and releases

All pipelines run on GitHub Actions.

| Workflow | Runs | Does |
| --- | --- | --- |
| [`ci.yml`](.github/workflows/ci.yml) | Pushes to `main`, pull requests, manually | Frontend checks and build, browser regression pages, Clippy, Rust and plugin tests. Pushes and pull requests that touch only docs or the website are skipped. |
| [`audit.yml`](.github/workflows/audit.yml) | Dependency changes, weekly, manually | npm and Cargo security advisories |
| [`release.yml`](.github/workflows/release.yml) | Manually | Builds and signs installers and publishes releases |
| [`msix.yml`](.github/workflows/msix.yml) | Manually | Builds the Microsoft Store package |
| [`screenshots.yml`](.github/workflows/screenshots.yml) | Manually | Captures the README screenshots |
| [`deploy-pages.yml`](.github/workflows/deploy-pages.yml) | Website changes, releases, screenshot runs, manually | Deploys the website |

Release signing and options are covered in the [release guide](docs/updater.md). Each release tag also provides source archives on the [releases page](https://github.com/ahmad-maqsood/skerry-island/releases).

### Documentation

| Document | Contents |
| --- | --- |
| [Architecture overview](docs/architecture/overview.md) | Runtime structure and code organization |
| [Data storage](docs/architecture/data-storage.md) | What is stored, and where |
| [External contracts](docs/architecture/contracts.md) | Storage keys, commands, events and file formats |
| [Design conventions](DESIGN.md) | UI decisions |
| [Screenshot guide](docs/SCREENSHOTS.md) | How the screenshots are captured |
| [Release checklist](docs/release-checklist.md) | Install and upgrade checks |
| [Microsoft Store](docs/microsoft-store.md) | Store publishing |

---

## Contributing

Bug reports, ideas and pull requests are welcome.

1. [Open an issue](https://github.com/ahmad-maqsood/skerry-island/issues) to discuss larger changes first.
2. Follow [AGENTS.md](AGENTS.md), [src/AGENTS.md](src/AGENTS.md) and [src-tauri/AGENTS.md](src-tauri/AGENTS.md); they apply to people and AI agents alike.
3. Run `pnpm check` and `pnpm build` for frontend changes. For Rust changes, run `cargo test` and `pnpm tauri build --no-bundle`.
4. Keep user-visible text in English.

## Security

Please report vulnerabilities privately, as described in [SECURITY.md](SECURITY.md).

## Licence and Credits

Developed by [Ahmad Maqsood](https://github.com/ahmad-maqsood).

Skerry's main application is a modified derivative of [Fly Island](https://github.com/flyl1u/fly-island) and is distributed under [GNU GPL-3.0-only](LICENSE). The project-origin and modification history are recorded in [NOTICE.md](NOTICE.md).

The optional plugin workspace crates under `plugins/` declare the MIT License; see [plugins/LICENSE-MIT](plugins/LICENSE-MIT). Third-party dependency license details and the current scope of the license inventory are explained in [NOTICE.md](NOTICE.md).

The clock widget's date and time are set in [Quicksand](https://github.com/andrew-paglinawan/QuicksandFamily), bundled under the [SIL Open Font License 1.1](licenses/Quicksand-OFL.txt).

The full GPL license text is configured for inclusion in the Windows installer bundles.
