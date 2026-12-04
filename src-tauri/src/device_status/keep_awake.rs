//! Keep awake: while on, a thread holds Windows' "stay on" request, which keeps the PC from
//! sleeping and the display from turning off. It is never saved: quitting Skerry or shutting Windows down ends it.

use std::{
    sync::{mpsc, Mutex, PoisonError},
    thread::{self, JoinHandle},
};

use crate::win32::session_actions::set_thread_keeps_awake;

/// The thread holding the request. Dropping `release` lets it give the request up and end.
struct Holder {
    release: mpsc::Sender<()>,
    thread: JoinHandle<()>,
}

static HOLDER: Mutex<Option<Holder>> = Mutex::new(None);

pub(super) fn is_on() -> bool {
    HOLDER.lock().unwrap_or_else(PoisonError::into_inner).is_some()
}

pub(super) fn set(on: bool) -> Result<(), String> {
    let mut holder = HOLDER.lock().unwrap_or_else(PoisonError::into_inner);
    if on == holder.is_some() {
        return Ok(());
    }
    if on {
        *holder = Some(start()?);
    } else if let Some(Holder { release, thread }) = holder.take() {
        drop(release);
        thread.join().map_err(|_| "Failed to stop keeping the PC awake.".to_string())?;
    }
    Ok(())
}

fn start() -> Result<Holder, String> {
    let (release, released) = mpsc::channel::<()>();
    let (report, reported) = mpsc::channel::<bool>();
    let thread = thread::Builder::new()
        .name("skerry-keep-awake".to_string())
        .spawn(move || {
            let accepted = set_thread_keeps_awake(true);
            let _ = report.send(accepted);
            if accepted {
                // Returns when the sender is dropped.
                let _ = released.recv();
                set_thread_keeps_awake(false);
            }
        })
        .map_err(|error| format!("Failed to keep the PC awake: {error}"))?;
    if reported.recv().unwrap_or(false) {
        Ok(Holder { release, thread })
    } else {
        Err("Windows did not accept the request to stay awake.".to_string())
    }
}
