//! Holds a window at the bottom of the window order for its whole life (desktop widgets).
//!
//! tao's `alwaysOnBottom` only rewrites `hwndInsertAfter` while a position change is on its way
//! in. Windows ignores that field when the change carries `SWP_NOZORDER`, and a new window starts
//! at the top of the order, so showing the window or pressing on it (which starts the system's
//! move loop to drag it) could leave it over other apps. This subclass turns every position
//! change into "go to the bottom", and refuses activation by the mouse.

use windows::Win32::{
    Foundation::{HWND, LPARAM, LRESULT, WPARAM},
    UI::{
        Shell::{DefSubclassProc, SetWindowSubclass},
        WindowsAndMessaging::{
            HWND_BOTTOM, MA_NOACTIVATE, SWP_NOZORDER, WINDOWPOS, WM_EXITSIZEMOVE, WM_MOUSEACTIVATE,
            WM_WINDOWPOSCHANGING,
        },
    },
};

use super::window::send_to_bottom;

const SUBCLASS_ID: usize = 0x534B_4254; // "SKBT"

/// Rewrites a pending position change so that it also puts the window at the bottom.
fn send_change_to_bottom(change: &mut WINDOWPOS) {
    change.hwndInsertAfter = HWND_BOTTOM;
    change.flags &= !SWP_NOZORDER;
}

unsafe extern "system" fn subclass_proc(
    window: HWND,
    message: u32,
    wparam: WPARAM,
    lparam: LPARAM,
    _id: usize,
    _data: usize,
) -> LRESULT {
    if message == WM_MOUSEACTIVATE {
        // The click still reaches the page; it just does not activate (and so raise) the window.
        return LRESULT(MA_NOACTIVATE as isize);
    }
    // SAFETY: forwards exactly the arguments this subclass procedure received.
    let result = unsafe { DefSubclassProc(window, message, wparam, lparam) };
    if message == WM_WINDOWPOSCHANGING && lparam.0 != 0 {
        // SAFETY: for WM_WINDOWPOSCHANGING the system passes a valid, writable WINDOWPOS in
        // lParam (checked non-null above) for the duration of this call. It is rewritten after
        // the rest of the chain, so nothing later undoes it.
        send_change_to_bottom(unsafe { &mut *(lparam.0 as *mut WINDOWPOS) });
    } else if message == WM_EXITSIZEMOVE {
        // The end of a drag: a last push down in case the move loop raised the window without
        // announcing it (SWP_NOSENDCHANGING skips the message above).
        send_to_bottom(window);
    }
    result
}

/// Keeps `window` at the bottom from now on. Must run on the thread that owns `window`
/// (SetWindowSubclass refuses other threads). Returns whether the subclass was installed.
pub(crate) fn hold_at_bottom(window: HWND) -> bool {
    // SAFETY: `subclass_proc` matches SUBCLASSPROC and uses no reference data; the subclass
    // lives as long as the window and is removed by the system with it.
    if !unsafe { SetWindowSubclass(window, Some(subclass_proc), SUBCLASS_ID, 0) }.as_bool() {
        return false;
    }
    send_to_bottom(window);
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    use windows::Win32::UI::WindowsAndMessaging::{SWP_NOACTIVATE, SWP_NOMOVE};

    #[test]
    fn a_change_that_would_keep_the_order_goes_to_the_bottom_too() {
        let mut change = WINDOWPOS {
            flags: SWP_NOZORDER | SWP_NOMOVE | SWP_NOACTIVATE,
            ..Default::default()
        };
        send_change_to_bottom(&mut change);
        assert_eq!(change.hwndInsertAfter, HWND_BOTTOM);
        assert_eq!(change.flags, SWP_NOMOVE | SWP_NOACTIVATE);
    }

    #[test]
    fn invalid_windows_are_refused() {
        assert!(!hold_at_bottom(HWND::default()));
    }
}
