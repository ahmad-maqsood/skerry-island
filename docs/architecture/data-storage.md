# Data Storage Locations

"App data" below means the Tauri app data directory, normally `%APPDATA%\com.ahmad-maqsood.skerry`.

## App data directory

| File or folder | Contents | Module |
|---|---|---|
| `clipboard-history.json` (with `.bak` and `.tmp`), `clipboard-images/` | Clipboard items, favourites, notes, settings, images and thumbnails. **Not encrypted.** Can be moved to a folder you choose | `clipboard_history/` |
| `clipboard-location.json` | The chosen clipboard folder | `clipboard_history/location.rs` |
| `clipboard-window.json`, `settings-window.json` | Window bounds | `clipboard_window/`, `settings_window/` |
| `file-shelf.json` | File shelf list: paths only, files are not copied | `file_shelf/` |
| `welcome/` | Welcome note placed on the shelf at first launch | `file_shelf/` |
| `lyrics-cache/*.json` | Online lyrics answers, including "not found" (retried after a week), at most 2000 | `lyrics/` |
| `plugins-state.json`, `plugins/<id>/`, `plugin-logs/` | Installed plugins, their non-secret settings and bounded logs | `plugin_host/` |
| `plugins-restore.json` | Restored plugin settings waiting for a reinstall | `config_transfer/` |
| `widgets.json` | Which widgets are on, and their positions | `widgets/` |
| `live-wallpaper.json` | Live wallpaper settings and video path | `live_wallpaper/` |
| `app-log.json`, `logs/` | Troubleshooting log switch and logs (off by default, about 10 MB at most) | `app_log/` |
| `backups/` | The last 3 settings copies made before an update | `config_transfer/auto_backup.rs` |
| `config-transfer-*.json` | Pending import, rollback journal and result report | `config_transfer/` |

## WebView2 `localStorage`

Settings, appearance presets, todos, scheduled todos, daily notes, archives, timers, language and feature switches. All keys start with `skerry-`; see [contracts.md](contracts.md).

## Windows

| Where | Data |
|---|---|
| Credential Manager `skerry.translation` | Translation API keys |
| Credential Manager `skerry.plugins` (account `<id>/<setting-key>`) | Plugin secrets, passed to plugins over stdin and never returned to the frontend |
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, value `Skerry` | Launch at startup (the Store package uses its `SkerryStartup` startup task) |

Controls tab switches change Windows' own settings. `HKCU\Software\Skerry\BatterySaverThreshold` keeps the earlier Battery saver threshold.

## Your own folders

| Data | Notes |
|---|---|
| Todo Markdown files | In the folder you choose. Conflicting edits are kept as `YYYY-MM-DD.conflict-<time>-island.md` and `-file.md` and are not cleaned up automatically |
| `.lrc` lyrics | Read only |
| Theme files | `skerry-theme-<time>.json`, saved to Downloads |

## Not saved to disk

Windows notifications, live system readings and media state are held in memory.

## Configuration backup

A backup holds `skerry-` `localStorage` values and permitted app data files. Clipboard history is included only when chosen. Credentials, device positions, logs, caches and plugin executables are left out. The format is in [contracts.md](contracts.md).
