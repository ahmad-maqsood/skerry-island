//! Tells when a webview's WebView2 process has died.
//!
//! WebView2 does not rebuild a window whose renderer exited: the window keeps its handle and
//! stays on screen, blank or frozen, and nothing in the app notices. This reports the failure so
//! the caller can rebuild the window, or at least log it.

use webview2_com::{
    Microsoft::Web::WebView2::Win32::{
        ICoreWebView2Controller, COREWEBVIEW2_PROCESS_FAILED_KIND,
        COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED,
        COREWEBVIEW2_PROCESS_FAILED_KIND_GPU_PROCESS_EXITED,
        COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED,
    },
    ProcessFailedEventHandler,
};

/// Which WebView2 process died.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Failure {
    /// The browser process shared by every webview of the app. Every window is affected and a
    /// new window cannot be built until the app restarts.
    Browser,
    /// This webview's page process. A new window of the same app works again.
    Renderer,
    /// The graphics process. WebView2 starts a new one by itself.
    Graphics,
    /// Anything else (an unresponsive page, a helper process); the raw WebView2 code.
    Other(i32),
}

impl Failure {
    fn from_kind(kind: COREWEBVIEW2_PROCESS_FAILED_KIND) -> Self {
        match kind {
            COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED => Self::Browser,
            COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED => Self::Renderer,
            COREWEBVIEW2_PROCESS_FAILED_KIND_GPU_PROCESS_EXITED => Self::Graphics,
            other => Self::Other(other.0),
        }
    }
}

/// Calls `on_failure` on the webview's thread each time one of its WebView2 processes dies. The
/// callback must return quickly and must not close the window itself: hand that to another thread.
/// Must run on the thread that owns the webview.
pub(crate) fn on_process_failed(
    controller: &ICoreWebView2Controller,
    on_failure: impl Fn(Failure) + 'static,
) -> Result<(), String> {
    let handler = ProcessFailedEventHandler::create(Box::new(move |_sender, args| {
        let Some(args) = args else { return Ok(()) };
        let mut kind = COREWEBVIEW2_PROCESS_FAILED_KIND::default();
        // SAFETY: `args` is a live COM reference and `kind` outlives the call.
        unsafe { args.ProcessFailedKind(&mut kind) }?;
        on_failure(Failure::from_kind(kind));
        Ok(())
    }));
    let mut token = 0_i64;
    // SAFETY: the controller is a live COM reference used on its own thread. The handler is
    // reference counted, so it stays alive as long as the webview keeps it; it is never removed
    // because it should last as long as the webview does.
    unsafe {
        controller
            .CoreWebView2()
            .and_then(|webview| webview.add_ProcessFailed(&handler, &mut token))
    }
    .map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_process_kinds_are_told_apart() {
        assert_eq!(Failure::from_kind(COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED), Failure::Browser);
        assert_eq!(Failure::from_kind(COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED), Failure::Renderer);
        assert_eq!(Failure::from_kind(COREWEBVIEW2_PROCESS_FAILED_KIND_GPU_PROCESS_EXITED), Failure::Graphics);
        assert_eq!(Failure::from_kind(COREWEBVIEW2_PROCESS_FAILED_KIND(99)), Failure::Other(99));
    }
}
