//! Setting the island window up, and building it again if it was ever destroyed, so that showing
//! the island always works without restarting the app.

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use tauri::{AppHandle, WebviewWindow, WebviewWindowBuilder};

use super::{
    apply_stage_geometry, start_cursor_passthrough_loop, start_monitor_follow_loop, IslandWindowState,
    WINDOW_LABEL,
};
use crate::win32;

/// Counts the island windows set up so far; the loops watching an older one end themselves.
static GENERATION: AtomicU64 = AtomicU64::new(0);
static REBUILDING: AtomicBool = AtomicBool::new(false);

pub(super) fn generation() -> u64 {
    GENERATION.load(Ordering::SeqCst)
}

/// Sizes and places a new island window, keeps it out of Alt+Tab and starts its loops. Must run
/// on the thread that owns the window.
pub(crate) fn prepare_window(window: WebviewWindow, state: IslandWindowState) {
    GENERATION.fetch_add(1, Ordering::SeqCst);
    if let Err(error) = apply_stage_geometry(&window, state, false) {
        eprintln!("failed to size and position island window: {error}");
    }
    if !window.hwnd().is_ok_and(win32::task_switcher::hide_from_task_switcher) {
        eprintln!("failed to keep the island window out of Alt+Tab");
    }
    start_monitor_follow_loop(window.clone());
    start_cursor_passthrough_loop(window);
}

/// Builds a missing island window again. Its page shows it once ready, as at start. Returns at
/// once: building a window from inside an event handler deadlocks on Windows.
pub(super) fn rebuild(app: &AppHandle) {
    if REBUILDING.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        if let Err(error) = build(&app) {
            eprintln!("failed to build the island window again: {error}");
        }
        REBUILDING.store(false, Ordering::SeqCst);
    });
}

fn build(app: &AppHandle) -> Result<(), String> {
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|window| window.label == WINDOW_LABEL)
        .ok_or_else(|| "The island's window config was not found.".to_string())?
        .clone();
    let window = WebviewWindowBuilder::from_config(app, &config)
        .map_err(|error| error.to_string())?
        .build()
        .map_err(|error| error.to_string())?;
    app.run_on_main_thread(move || prepare_window(window, super::read_window_state()))
        .map_err(|error| error.to_string())
}
