//! Clipboard change notifications (`WM_CLIPBOARDUPDATE`) and privacy markers.

use std::{thread, time::Duration};

use windows::{
    core::{w, Result},
    Win32::{
        Foundation::{HGLOBAL, HWND},
        System::{
            DataExchange::{
                AddClipboardFormatListener, CloseClipboard, GetClipboardData,
                IsClipboardFormatAvailable, OpenClipboard, RegisterClipboardFormatW,
                RemoveClipboardFormatListener,
            },
            Memory::{GlobalLock, GlobalUnlock},
        },
    },
};

/// Sends `WM_CLIPBOARDUPDATE` to `window` whenever the clipboard changes.
pub(crate) fn add_format_listener(window: HWND) -> Result<()> {
    // SAFETY: takes the HWND by value and fails for invalid windows.
    unsafe { AddClipboardFormatListener(window) }
}

pub(crate) fn remove_format_listener(window: HWND) -> Result<()> {
    // SAFETY: takes the HWND by value; fails harmlessly if not registered.
    unsafe { RemoveClipboardFormatListener(window) }
}

const OPEN_ATTEMPTS: u32 = 5;
const OPEN_RETRY_DELAY: Duration = Duration::from_millis(10);

/// What the `CanIncludeInClipboardHistory` format says about the current content.
#[derive(Clone, Copy)]
enum CanInclude {
    Absent,
    /// Present, but its value could not be read.
    Unreadable,
    Value(u32),
}

/// Evaluates privacy exclusion based on standard Windows clipboard formats:
/// 1. "ExcludeClipboardContentFromMonitorProcessing"
/// 2. "Clipboard Viewer Ignore"
/// 3. "CanIncludeInClipboardHistory" (where DWORD == 0 excludes from history)
///
/// A marker that is present but unreadable counts as private.
fn evaluate_privacy_markers(exclude_present: bool, viewer_ignore_present: bool, can_include: CanInclude) -> bool {
    exclude_present || viewer_ignore_present || matches!(can_include, CanInclude::Unreadable | CanInclude::Value(0))
}

/// Checks whether the system clipboard currently contains privacy markers indicating
/// that monitoring tools or clipboard history managers must skip capturing.
pub(crate) fn is_clipboard_marked_private() -> bool {
    // SAFETY: RegisterClipboardFormatW safely registers or looks up format names.
    let exclude_format = unsafe { RegisterClipboardFormatW(w!("ExcludeClipboardContentFromMonitorProcessing")) };
    // SAFETY: IsClipboardFormatAvailable only reads the format registered above.
    let exclude_present = exclude_format != 0 && unsafe { IsClipboardFormatAvailable(exclude_format) }.is_ok();

    // SAFETY: RegisterClipboardFormatW safely registers or looks up format names.
    let viewer_ignore_format = unsafe { RegisterClipboardFormatW(w!("Clipboard Viewer Ignore")) };
    // SAFETY: IsClipboardFormatAvailable only reads the format registered above.
    let viewer_ignore_present = viewer_ignore_format != 0 && unsafe { IsClipboardFormatAvailable(viewer_ignore_format) }.is_ok();

    if exclude_present || viewer_ignore_present {
        return true;
    }

    // SAFETY: RegisterClipboardFormatW safely registers or looks up format names.
    let can_include_format = unsafe { RegisterClipboardFormatW(w!("CanIncludeInClipboardHistory")) };
    // SAFETY: IsClipboardFormatAvailable only reads the format registered above.
    let can_include_present = can_include_format != 0 && unsafe { IsClipboardFormatAvailable(can_include_format) }.is_ok();

    let can_include = if can_include_present {
        read_dword(can_include_format).map_or(CanInclude::Unreadable, CanInclude::Value)
    } else {
        CanInclude::Absent
    };
    evaluate_privacy_markers(exclude_present, viewer_ignore_present, can_include)
}

/// Reads a DWORD clipboard format, or `None` when the clipboard or its data cannot be read.
fn read_dword(format: u32) -> Option<u32> {
    if !open_with_retry() {
        return None;
    }
    let mut value = None;
    // SAFETY: the clipboard is open; GetClipboardData fails if the format is not present.
    if let Ok(handle) = unsafe { GetClipboardData(format) } {
        if !handle.is_invalid() {
            let hglobal = HGLOBAL(handle.0 as *mut _);
            // SAFETY: GlobalLock acquires a pointer to the memory block if valid.
            let ptr = unsafe { GlobalLock(hglobal) };
            if !ptr.is_null() {
                // SAFETY: ptr is non-null and valid for reading a u32 (DWORD).
                value = Some(unsafe { std::ptr::read_unaligned(ptr as *const u32) });
                // SAFETY: GlobalUnlock releases the HGLOBAL lock.
                let _ = unsafe { GlobalUnlock(hglobal) };
            }
        }
    }
    // SAFETY: CloseClipboard closes the clipboard opened above.
    let _ = unsafe { CloseClipboard() };
    value
}

/// Opens the clipboard, waiting briefly while another program holds it.
fn open_with_retry() -> bool {
    for attempt in 1..=OPEN_ATTEMPTS {
        // SAFETY: OpenClipboard opens the clipboard for inspection without associating a window.
        if unsafe { OpenClipboard(None) }.is_ok() {
            return true;
        }
        if attempt < OPEN_ATTEMPTS {
            thread::sleep(OPEN_RETRY_DELAY);
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn privacy_evaluation_respects_exclude_format() {
        assert!(evaluate_privacy_markers(true, false, CanInclude::Absent));
        assert!(evaluate_privacy_markers(true, true, CanInclude::Value(1)));
    }

    #[test]
    fn privacy_evaluation_respects_viewer_ignore_format() {
        assert!(evaluate_privacy_markers(false, true, CanInclude::Absent));
        assert!(evaluate_privacy_markers(false, true, CanInclude::Value(1)));
    }

    #[test]
    fn privacy_evaluation_respects_can_include_in_clipboard_history() {
        // DWORD 0 means do NOT include
        assert!(evaluate_privacy_markers(false, false, CanInclude::Value(0)));
        // DWORD 1 (or non-zero) means it CAN be included
        assert!(!evaluate_privacy_markers(false, false, CanInclude::Value(1)));
        // No marker means standard capture is permitted
        assert!(!evaluate_privacy_markers(false, false, CanInclude::Absent));
    }

    #[test]
    fn unreadable_marker_counts_as_private() {
        assert!(evaluate_privacy_markers(false, false, CanInclude::Unreadable));
    }
}
