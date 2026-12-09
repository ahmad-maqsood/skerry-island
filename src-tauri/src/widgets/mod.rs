//! Desktop widgets (Settings → Advanced → Widgets): small movable windows on the desktop, each off
//! by default and created only while switched on. The clock came first. A widget's window sits
//! at the bottom of the window order, takes no focus (so dragging it never lifts it over an app)
//! and is left out of Desktop Duplication, which is how it reads what is behind it to pick colours.
//! The desktop owns it, so "Show desktop" leaves it on screen. A close request (Alt+F4) is
//! refused in lib.rs; only switching the widget off removes it.

mod backdrop;
mod model;
mod sampler;

use std::{
    fs,
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex, MutexGuard, PoisonError,
    },
    thread,
    time::Duration,
};

use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, WebviewWindow, WebviewWindowBuilder};
use windows::Win32::Foundation::HWND;

use backdrop::Backdrop;
use crate::win32::webview_recovery::{self, Failure};
use model::{reachable, Backoff, Kind, Position, Settings, WidgetsState};

/// Told to every window when a switch changes. Mirrored in src/features/widgets/api.ts.
const CHANGED_EVENT: &str = "widgets-changed";
/// In the app data directory, read at startup.
const SETTINGS_FILE: &str = "widgets.json";
/// Gap from the screen's side edge where a widget first appears, in logical pixels.
const FIRST_MARGIN_SIDE: f64 = 80.0;

static SETTINGS: Mutex<Settings> = Mutex::new(Settings {
    clock: false,
    clock_position: None,
    focus: false,
    focus_position: None,
    locked: false,
});
/// Whether the clock window could be left out of Desktop Duplication (Windows 10 1709 and later).
static CLOCK_EXCLUDED: AtomicBool = AtomicBool::new(false);
/// Held while a widget window is opened or closed, so the watch cannot reopen one being closed.
static LIFECYCLE: Mutex<()> = Mutex::new(());
static QUITTING: AtomicBool = AtomicBool::new(false);
/// How long the watch waits before it tries to bring back a widget that keeps failing, one for each widget.
static BACKOFF: Mutex<[Backoff; Kind::ALL.len()]> = Mutex::new([Backoff::NEW; Kind::ALL.len()]);
/// How often the watch checks that each widget exists and the running desktop owns it.
const WATCH_INTERVAL: Duration = Duration::from_secs(3);

fn lifecycle() -> MutexGuard<'static, ()> {
    LIFECYCLE.lock().unwrap_or_else(PoisonError::into_inner)
}

fn with_backoff<T>(kind: Kind, change: impl FnOnce(&mut Backoff) -> T) -> T {
    let mut all = BACKOFF.lock().unwrap_or_else(PoisonError::into_inner);
    let slot = Kind::ALL.iter().position(|candidate| *candidate == kind).unwrap_or(0);
    match all.get_mut(slot) {
        Some(backoff) => change(backoff),
        None => {
            let mut unused = Backoff::NEW;
            change(&mut unused)
        }
    }
}

fn settings() -> MutexGuard<'static, Settings> {
    SETTINGS.lock().unwrap_or_else(PoisonError::into_inner)
}

fn settings_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map(|dir| dir.join(SETTINGS_FILE)).map_err(|error| error.to_string())
}

fn save(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let path = settings_path(app)?;
    let text = serde_json::to_string(settings).map_err(|error| error.to_string())?;
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|error| error.to_string())?;
    }
    fs::write(path, text).map_err(|error| format!("Could not save the widget settings: {error}"))
}

/// Where the window goes: the saved place if it can still be reached, else near the top right of
/// the screen it would open on (the left for some widgets, so they do not start on each other).
fn place(app: &AppHandle, window: &WebviewWindow, kind: Kind) {
    let scale = window.scale_factor().unwrap_or(1.0);
    let size = window.outer_size().map_or((560, 230), |size| (size.width as i32, size.height as i32));
    let monitors = app.available_monitors().unwrap_or_default();
    let screens: Vec<(i32, i32, i32, i32)> = monitors
        .iter()
        .map(|monitor| {
            let (position, extent) = (monitor.position(), monitor.size());
            (position.x, position.y, position.x + extent.width as i32, position.y + extent.height as i32)
        })
        .collect();
    let saved = settings().position(kind).filter(|position| reachable(*position, size, &screens));
    let target = saved.or_else(|| {
        let monitor = app.primary_monitor().ok().flatten().or_else(|| monitors.first().cloned())?;
        let area = monitor.work_area();
        let (right, top) = kind.first_place();
        let margin = (FIRST_MARGIN_SIDE * scale) as i32;
        let x = if right { area.position.x + area.size.width as i32 - size.0 - margin } else { area.position.x + margin };
        Some(Position { x, y: area.position.y + (top * scale) as i32 })
    });
    if let Some(target) = target {
        let _ = window.set_position(PhysicalPosition::new(target.x, target.y));
    }
}

fn open(app: &AppHandle, kind: Kind) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(kind.label()) {
        return window.show().map_err(|error| error.to_string());
    }
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|window| window.label == kind.label())
        .ok_or_else(|| format!("The {} widget's window config was not found.", kind.id()))?
        .clone();
    let window = WebviewWindowBuilder::from_config(app, &config)
        .map_err(|error| error.to_string())?
        .visible(false)
        .build()
        .map_err(|error| error.to_string())?;
    // Only the clock picks its colour from what is behind it; the others are cards.
    if kind == Kind::Clock {
        let excluded = window.hwnd().is_ok_and(|handle| crate::win32::desktop_duplication::exclude_from_capture(handle, true));
        CLOCK_EXCLUDED.store(excluded, Ordering::Relaxed);
    }
    place(app, &window, kind);
    reopen_when_renderer_dies(app, &window, kind);
    // Queued ahead of the show below: the subclass can only be installed on the window's thread.
    let handle = window.hwnd().map_err(|error| error.to_string())?.0 as isize;
    app.run_on_main_thread(move || {
        let widget = HWND(handle as *mut _);
        if !crate::win32::bottom_window::hold_at_bottom(widget) {
            eprintln!("widgets: could not hold a widget at the bottom of the window order");
        }
        if !crate::win32::bottom_window::own_by_desktop(widget) {
            eprintln!("widgets: could not keep a widget on screen for Show desktop");
        }
    })
    .map_err(|error| error.to_string())?;
    window.show().map_err(|error| error.to_string())?;
    keep_at_bottom(app);
    Ok(())
}

/// A widget whose page process has died stays on screen as a blank, frozen window: its handle
/// still exists, so `watch` would never notice. Closing it lets the next `watch` open a new one.
/// Other failures are only logged: the graphics process restarts by itself, and a dead browser
/// process takes every window with it, so a new window could not be built before a restart.
fn reopen_when_renderer_dies(app: &AppHandle, window: &WebviewWindow, kind: Kind) {
    let app = app.clone();
    let result = window.with_webview(move |webview| {
        let on_failure = move |failure: Failure| {
            eprintln!("widgets: the {} widget's webview had a process fail: {failure:?}", kind.id());
            if failure != Failure::Renderer {
                return;
            }
            // Counted as a failure, so a renderer that dies again and again is not rebuilt every
            // few seconds forever.
            with_backoff(kind, Backoff::failed);
            // Closing a window from inside its own webview's callback is not safe: do it elsewhere.
            let app = app.clone();
            thread::spawn(move || {
                if let Some(window) = app.get_webview_window(kind.label()) {
                    let _ = window.destroy();
                }
            });
        };
        if let Err(error) = webview_recovery::on_process_failed(&webview.controller(), on_failure) {
            eprintln!("widgets: could not watch the {} widget's webview: {error}", kind.id());
        }
    });
    if let Err(error) = result {
        eprintln!("widgets: failed to reach the {} widget's webview: {error}", kind.id());
    }
}

/// Keeps where a widget is now, for the next start.
fn remember_position(app: &AppHandle, kind: Kind) {
    let Some(window) = app.get_webview_window(kind.label()) else { return };
    let Ok(position) = window.outer_position() else { return };
    let mut current = settings();
    let next = Position { x: position.x, y: position.y };
    if current.position(kind) != Some(next) {
        current.set_position(kind, next);
        let copy = current.clone();
        drop(current);
        if let Err(error) = save(app, &copy) {
            eprintln!("widgets: {error}");
        }
    }
}

fn close(app: &AppHandle, kind: Kind) {
    remember_position(app, kind);
    if let Some(window) = app.get_webview_window(kind.label()) {
        let _ = window.destroy();
    }
}

/// Whether `label` names a widget window.
pub(crate) fn is_widget(label: &str) -> bool {
    Kind::from_label(label).is_some()
}

/// Puts the open widgets back at the bottom of the window order. The island takes and gives
/// back the keyboard focus as it is used, and the window that gets it can end up over a widget.
pub(crate) fn keep_at_bottom(app: &AppHandle) {
    for kind in Kind::ALL {
        if let Some(handle) = app.get_webview_window(kind.label()).and_then(|window| window.hwnd().ok()) {
            crate::win32::window::send_to_bottom(handle);
        }
    }
}

/// Restarting Explorer replaces the desktop that owns a widget, and can destroy the widget with
/// it. Gives a surviving window to the new desktop, and opens a destroyed one again.
fn watch(app: &AppHandle, kind: Kind) {
    let _guard = lifecycle();
    if QUITTING.load(Ordering::Relaxed) || !settings().enabled(kind) {
        return;
    }
    let Some(window) = app.get_webview_window(kind.label()) else {
        if with_backoff(kind, Backoff::skip) {
            return;
        }
        if let Err(error) = open(app, kind) {
            with_backoff(kind, Backoff::failed);
            eprintln!("widgets: failed to reopen the {} widget: {error}", kind.id());
        }
        return;
    };
    let Ok(handle) = window.hwnd() else { return };
    if !crate::win32::bottom_window::exists(handle) {
        // The next check opens a new one.
        with_backoff(kind, Backoff::failed);
        let _ = window.destroy();
        return;
    }
    with_backoff(kind, Backoff::healthy_tick);
    let handle = handle.0 as isize;
    let _ = app.run_on_main_thread(move || {
        crate::win32::bottom_window::own_by_desktop(HWND(handle as *mut _));
    });
}

/// Opens the widgets that were left on.
pub(crate) fn init(app: &AppHandle) {
    let saved = settings_path(app)
        .ok()
        .and_then(|path| fs::read_to_string(path).ok())
        .and_then(|text| serde_json::from_str::<Settings>(&text).ok())
        .unwrap_or_default();
    *settings() = saved.clone();
    for kind in Kind::ALL.into_iter().filter(|kind| saved.enabled(*kind)) {
        if let Err(error) = open(app, kind) {
            eprintln!("failed to open the {} widget: {error}", kind.id());
        }
    }
    let app = app.clone();
    thread::spawn(move || {
        while !QUITTING.load(Ordering::Relaxed) {
            thread::sleep(WATCH_INTERVAL);
            for kind in Kind::ALL {
                watch(&app, kind);
            }
        }
    });
}

/// Keeps the positions as the app exits.
pub(crate) fn shutdown(app: &AppHandle) {
    QUITTING.store(true, Ordering::Relaxed);
    for kind in Kind::ALL {
        remember_position(app, kind);
    }
}

#[tauri::command]
pub async fn get_widgets() -> WidgetsState {
    settings().state()
}

#[tauri::command]
pub async fn set_widget(app: AppHandle, widget: String, enabled: bool) -> Result<WidgetsState, String> {
    let kind = Kind::from_id(&widget).ok_or_else(|| format!("Unknown widget: {widget}"))?;
    let _guard = lifecycle();
    if !enabled {
        close(&app, kind);
    }
    let snapshot = {
        let mut current = settings();
        current.set_enabled(kind, enabled);
        current.clone()
    };
    save(&app, &snapshot)?;
    if enabled {
        with_backoff(kind, Backoff::reset);
        open(&app, kind)?;
    }
    let _ = app.emit(CHANGED_EVENT, snapshot.state());
    Ok(snapshot.state())
}

/// Holds every widget where it is, or lets them be dragged again. The widget pages follow the
/// event and drop their drag regions.
#[tauri::command]
pub async fn set_widgets_locked(app: AppHandle, locked: bool) -> Result<WidgetsState, String> {
    let _guard = lifecycle();
    let snapshot = {
        let mut current = settings();
        current.locked = locked;
        current.clone()
    };
    save(&app, &snapshot)?;
    let _ = app.emit(CHANGED_EVENT, snapshot.state());
    Ok(snapshot.state())
}

/// Called by a widget after it has been dragged, so the place survives a restart.
#[tauri::command]
pub async fn save_widget_position(app: AppHandle, window: WebviewWindow) {
    if let Some(kind) = Kind::from_label(window.label()) {
        remember_position(&app, kind);
    }
}

/// What is behind the clock right now; `None` where that cannot be read or while an app window is
/// open on its screen, in which case the widget keeps the colour it has.
#[tauri::command]
pub async fn sample_widget_backdrop(app: AppHandle) -> Result<Option<Backdrop>, String> {
    if !CLOCK_EXCLUDED.load(Ordering::Relaxed) {
        return Ok(None);
    }
    let window = app.get_webview_window(Kind::Clock.label()).ok_or_else(|| "The clock widget is not open.".to_string())?;
    let handle = window.hwnd().map_err(|error| error.to_string())?.0 as isize;
    tauri::async_runtime::spawn_blocking(move || sampler::sample(handle))
        .await
        .map_err(|error| error.to_string())?
}

macro_rules! tauri_commands {
    ($next:ident [$($done:tt)*] $($rest:tt)*) => {
        $next!([$($done)*
            crate::widgets::get_widgets,
            crate::widgets::set_widget,
            crate::widgets::set_widgets_locked,
            crate::widgets::save_widget_position,
            crate::widgets::sample_widget_backdrop,
        ] $($rest)*)
    };
}
pub(crate) use tauri_commands;
