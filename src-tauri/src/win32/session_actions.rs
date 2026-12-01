//! Things done to the whole Windows session: telling apps the theme changed, locking the PC,
//! turning the display off and keeping the PC awake.

use windows::{
    core::w,
    Win32::{
        Foundation::{HWND, LPARAM, WPARAM},
        System::{
            Power::{SetThreadExecutionState, ES_CONTINUOUS, ES_DISPLAY_REQUIRED, ES_SYSTEM_REQUIRED},
            Shutdown::LockWorkStation,
        },
        UI::WindowsAndMessaging::{
            PostMessageW, SendMessageTimeoutW, HWND_BROADCAST, SC_MONITORPOWER, SMTO_ABORTIFHUNG, WM_SETTINGCHANGE,
            WM_SYSCOMMAND,
        },
    },
};

/// How long each window is given to take the theme notice before it is skipped.
const BROADCAST_TIMEOUT_MS: u32 = 200;
/// The `SC_MONITORPOWER` argument that switches the display off.
const MONITOR_OFF: isize = 2;

/// Tells every top-level window that the colour theme changed, as Windows Settings does.
pub(crate) fn announce_theme_change() {
    let area = w!("ImmersiveColorSet");
    // SAFETY: `area` is a static NUL-terminated wide string, valid for as long as any window may
    // read it. SendMessageTimeoutW marshals it for WM_SETTINGCHANGE, and no result is asked for.
    unsafe {
        SendMessageTimeoutW(
            HWND_BROADCAST,
            WM_SETTINGCHANGE,
            WPARAM(0),
            LPARAM(area.as_ptr() as isize),
            SMTO_ABORTIFHUNG,
            BROADCAST_TIMEOUT_MS,
            None,
        );
    }
}

/// Locks the PC, as Windows key + L does.
pub(crate) fn lock() -> windows::core::Result<()> {
    // SAFETY: LockWorkStation takes no arguments.
    unsafe { LockWorkStation() }
}

/// Switches the display off through `window`; moving the mouse or pressing a key wakes it.
pub(crate) fn turn_display_off(window: HWND) -> windows::core::Result<()> {
    // SAFETY: the message carries plain values only; posting to a window that is gone just fails.
    unsafe {
        PostMessageW(Some(window), WM_SYSCOMMAND, WPARAM(SC_MONITORPOWER as usize), LPARAM(MONITOR_OFF))
    }
}

/// Asks Windows to keep the PC and its display on, or stops asking. The request belongs to the
/// calling thread and ends with it, so the caller keeps that thread alive. False if refused.
pub(crate) fn set_thread_keeps_awake(awake: bool) -> bool {
    let state = if awake { ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED } else { ES_CONTINUOUS };
    // SAFETY: SetThreadExecutionState takes only flags.
    let previous = unsafe { SetThreadExecutionState(state) };
    previous.0 != 0
}
