# Content Security Policy

`app.security.csp` in `src-tauri/tauri.conf.json` limits what the app's windows may load (added 2026-11-30).

- Scripts: only the bundled ones.
- Images: bundled files and `data:` URLs (covers, notification logos, clipboard and file thumbnails come from Rust that way).
- Fonts and sounds: bundled files.
- Connections: the app itself and Tauri IPC. Web requests (weather, lyrics, translation, changelog, plugins, updates) are made by Rust, which this policy does not cover.
- Styles also allow inline ones.

A feature that makes the web page load something new must add its source here and in `tests/unit/csp.test.mjs`. `pnpm tauri dev` loads the Vite server, so check such a change in a built app.
