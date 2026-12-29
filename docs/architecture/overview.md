# Architecture Overview

How Skerry is put together at run time. Coding rules are in [AGENTS.md](../../AGENTS.md), [src/AGENTS.md](../../src/AGENTS.md) (frontend) and [src-tauri/AGENTS.md](../../src-tauri/AGENTS.md) (Rust).

## Runtime

```text
┌──────────────────── WebView2 (one bundle, dispatched by ?window=) ────────────────────┐
│  main (island)   translation   clipboard   settings   widget-clock   widget-focus     │
└──────────┬────────────────────────────────────────────────────────────────────────────┘
           │ invoke (commands)                        ▲ emit / emit_to (events)
           ▼                                          │
┌──────────┴───────────────────────── Rust (Tauri 2) ───────────────────────────────────┐
│  lib.rs: plugins, setup, window events, generate_handler!                             │
│  Domain modules under src-tauri/src/, each listing its own tauri_commands!            │
│  unsafe Win32 / COM code only under win32/                                            │
└──────────┬────────────────────────────────────────────────────────────────────────────┘
           ▼
   Windows (Win32 / WinRT), Credential Manager, plugin processes (stdio)
```

Only `main` is created at startup. The other windows have `create: false` and are built when needed.

## Native modules

| Module | Responsibility |
|---|---|
| `island/` | Main window geometry, tucking, click-through, glass capture, shortcuts, game hide |
| `system/` | Startup, updater, full-screen detection, todo Markdown export and sync |
| `system_notifications/` | Windows toast listener |
| `media_control/` | Media sessions (GSMTC), volume, media shortcuts |
| `lyrics/` | Local `.lrc` folder, then LRCLIB if online lyrics are on, with a cache |
| `clipboard_history/`, `clipboard_window/` | Clipboard history and its own window |
| `file_shelf/` | File shelf list, icons, thumbnails, drag out |
| `translation/` | Translation providers, window and shortcut |
| `device_status/`, `brightness/` | Controls tab switches and device pop-ups |
| `system_monitor/` | CPU, memory, drive and network sampling |
| `weather/` | Current reading and Weather tab forecast from Open-Meteo, with OpenStreetMap city search as a fallback |
| `widgets/`, `live_wallpaper/` | Desktop widgets and video wallpaper |
| `privacy_indicator/` | Microphone and camera use |
| `plugin_host/` | Plugin API v1: manifests, packages, processes |
| `settings_window/`, `tray.rs`, `tray/` | Settings window and tray icon |
| `config_transfer/`, `changelog/`, `app_log/` | Backup and restore, release notes, troubleshooting log |

## Frontend

```text
main.tsx → windows/ → features/ → components/, lib/, i18n/, styles/
```

`windows/` composes features into each window. The target structure and rules are in [src/AGENTS.md](../../src/AGENTS.md).

## Release flags

[`release-features.json`](../../release-features.json) is read by both sides. Its only flag is `plugins`, currently on. The frontend reads it through `features/releaseFlags.ts`; `src-tauri/build.rs` turns it into the `skerry_plugins` cfg, exposed by `release_flags.rs`.

## Startup and configuration restore

A pending configuration import is applied to native files before services start. Every window waits for it before React mounts, and the main window confirms completion after restoring `localStorage`.

## Todo file sync

When two-way sync is on, `features/todos/todoMarkdownSync.ts` merges the island's list with the day's Markdown file, and `system/todo_sync.rs` provides restricted reads and version-checked writes. When it is off (the default), `system/todo_export.rs` only writes.

## More

- [Data storage](data-storage.md)
- [External contracts](contracts.md)
- [Content Security Policy](csp.md)
- [Plugin Development Guide](../plugins/README.md)
