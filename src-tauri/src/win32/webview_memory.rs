//! WebView2's memory usage target level.

use webview2_com::Microsoft::Web::WebView2::Win32::{
    ICoreWebView2Controller, ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
    COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
};
use windows::core::Interface;

/// Asks a webview to use less memory (`low`), or to go back to normal. Scripts and timers keep
/// running at either level. Must run on the thread that owns the webview. Fails on a WebView2
/// Runtime too old to have the setting.
pub(crate) fn set_low_target(controller: &ICoreWebView2Controller, low: bool) -> Result<(), String> {
    let level = if low {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW
    } else {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL
    };
    // SAFETY: the controller is a live COM reference used on its own thread, and the calls pass
    // no pointers of ours.
    unsafe {
        controller
            .CoreWebView2()
            .and_then(|webview| webview.cast::<ICoreWebView2_19>())
            .and_then(|webview| webview.SetMemoryUsageTargetLevel(level))
    }
    .map_err(|error| error.to_string())
}
