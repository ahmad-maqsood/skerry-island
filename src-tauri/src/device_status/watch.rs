//! Tells the island when the volume, the built-in display's brightness or Caps Lock changes, so
//! it does not have to keep asking.
//!
//! Volume and brightness come from Windows' own events. A source whose listener cannot start, or
//! stops, is reported as not watched, and the island goes back to polling it. Windows has no
//! notice for Caps Lock short of a global keyboard hook (which antivirus tools rightly distrust),
//! so it is checked here and the island is told only when it changes.

use std::{
    sync::{
        atomic::{AtomicBool, AtomicU64, Ordering},
        mpsc,
    },
    thread,
    time::Duration,
};

use serde::Serialize;
use tauri::{AppHandle, Emitter};

use crate::win32::{
    self,
    audio_events::{AudioEvent, OutputListener},
};

// Mirrored by the constants in `src/features/device-status/api.ts`.
const VOLUME_EVENT: &str = "system-volume-changed";
const BRIGHTNESS_EVENT: &str = "display-brightness-changed";
const CAPS_LOCK_EVENT: &str = "caps-lock-changed";
const LOST_EVENT: &str = "device-watch-lost";

/// The gap kept between two volume events. The first is sent at once; a burst that follows is
/// told as its newest value, about once a frame.
const VOLUME_GAP: Duration = Duration::from_millis(16);
const CAPS_LOCK_CHECK: Duration = Duration::from_millis(100);

static VOLUME_WATCHED: AtomicBool = AtomicBool::new(false);
static BRIGHTNESS_WATCHED: AtomicBool = AtomicBool::new(false);
/// Each switch of the Caps Lock watch ends the thread of the one before.
static CAPS_LOCK_RUN: AtomicU64 = AtomicU64::new(0);

/// Mirrored by `DeviceWatch` in `src/features/device-status/api.ts`.
#[derive(Serialize)]
pub struct DeviceWatch {
    volume: bool,
    brightness: bool,
}

/// Starts whichever listeners are not running and says which ones are.
pub(super) fn start(app: &AppHandle) -> DeviceWatch {
    DeviceWatch {
        volume: ensure(&VOLUME_WATCHED, "volume", app, watch_volume),
        brightness: ensure(&BRIGHTNESS_WATCHED, "brightness", app, watch_brightness),
    }
}

/// Runs `watch` on its own thread unless it is running. It reports on `ready` once it listens.
fn ensure(
    running: &'static AtomicBool,
    source: &'static str,
    app: &AppHandle,
    watch: fn(&AppHandle, &mpsc::Sender<()>) -> Result<(), String>,
) -> bool {
    if running.swap(true, Ordering::AcqRel) {
        return true;
    }
    let app = app.clone();
    let (ready, listening) = mpsc::channel();
    let started = thread::Builder::new().name(format!("{source}-watcher")).spawn(move || {
        if let Err(error) = watch(&app, &ready) {
            eprintln!("the {source} watcher stopped: {error}");
        }
        running.store(false, Ordering::Release);
        let _ = app.emit(LOST_EVENT, source);
    });
    // A thread that ends before it listens drops `ready`, which ends the wait with an error.
    let ok = started.is_ok() && listening.recv().is_ok();
    if !ok {
        running.store(false, Ordering::Release);
    }
    ok
}

fn watch_volume(app: &AppHandle, ready: &mpsc::Sender<()>) -> Result<(), String> {
    // Declared first, so COM is left only after the listener is gone.
    let _com = win32::com::ComApartment::multithreaded().map_err(|error| error.to_string())?;
    let (sender, events) = mpsc::channel();
    let mut listener = OutputListener::start(sender).map_err(|error| error.to_string())?;
    listener.follow_default().map_err(|error| error.to_string())?;
    let _ = ready.send(());
    while let Ok(first) = events.recv() {
        let mut level = None;
        let mut moved = false;
        for event in std::iter::once(first).chain(events.try_iter()) {
            match event {
                AudioEvent::Volume(value) => level = Some(value),
                AudioEvent::DefaultOutput => moved = true,
            }
        }
        if moved {
            // The new device's level, which the island compares with the old one as before.
            level = listener.follow_default().map_err(|error| error.to_string())?;
        }
        if let Some(level) = level {
            let _ = app.emit(VOLUME_EVENT, level);
            thread::sleep(VOLUME_GAP);
        }
    }
    Ok(())
}

fn watch_brightness(app: &AppHandle, ready: &mpsc::Sender<()>) -> Result<(), String> {
    crate::brightness::watch(
        || {
            let _ = ready.send(());
        },
        |percent| {
            let _ = app.emit(BRIGHTNESS_EVENT, percent);
        },
    )
}

/// Starts or ends the Caps Lock check.
pub(super) fn set_caps_lock(app: &AppHandle, enabled: bool) -> Result<(), String> {
    let run = CAPS_LOCK_RUN.fetch_add(1, Ordering::AcqRel) + 1;
    if !enabled {
        return Ok(());
    }
    let app = app.clone();
    let mut previous = win32::input::is_caps_lock_on();
    thread::Builder::new()
        .name("caps-lock-watcher".into())
        .spawn(move || {
            while CAPS_LOCK_RUN.load(Ordering::Acquire) == run {
                let on = win32::input::is_caps_lock_on();
                if on != previous {
                    previous = on;
                    let _ = app.emit(CAPS_LOCK_EVENT, on);
                }
                thread::sleep(CAPS_LOCK_CHECK);
            }
        })
        .map(drop)
        .map_err(|error| format!("Failed to start the Caps Lock check: {error}"))
}
