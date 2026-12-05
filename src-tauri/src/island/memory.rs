//! Lowers the island webview's memory target while the island is tucked or hidden.

use std::{
    sync::{
        atomic::{AtomicU64, Ordering},
        Mutex, PoisonError,
    },
    thread,
    time::Duration,
};
use tauri::WebviewWindow;

use crate::win32;

/// How long the island stays out of use before memory is given back, so that a quick peek or a
/// hide and show does not page everything out and straight back in.
const IDLE_DELAY: Duration = Duration::from_secs(5);

static IDLE: Mutex<bool> = Mutex::new(false);
/// Counts the changes of `IDLE`, so that a delayed request overtaken by a later one is dropped.
static CHANGES: AtomicU64 = AtomicU64::new(0);

/// Call when the island may have gone out of use (`idle`) or come back into use.
pub(super) fn set_idle(window: &WebviewWindow, idle: bool) {
    let change = {
        let mut current = IDLE.lock().unwrap_or_else(PoisonError::into_inner);
        if *current == idle {
            return;
        }
        *current = idle;
        CHANGES.fetch_add(1, Ordering::SeqCst) + 1
    };
    if !idle {
        apply(window, false, change);
        return;
    }
    let window = window.clone();
    thread::spawn(move || {
        thread::sleep(IDLE_DELAY);
        apply(&window, true, change);
    });
}

/// Sets the level on the webview's own thread, unless a later change has overtaken this one by then.
fn apply(window: &WebviewWindow, low: bool, change: u64) {
    let result = window.with_webview(move |webview| {
        if CHANGES.load(Ordering::SeqCst) != change {
            return;
        }
        if let Err(error) = win32::webview_memory::set_low_target(&webview.controller(), low) {
            eprintln!("island: failed to set the webview memory target: {error}");
        }
    });
    if let Err(error) = result {
        eprintln!("island: failed to reach the webview: {error}");
    }
}
