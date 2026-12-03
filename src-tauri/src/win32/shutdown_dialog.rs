//! The Windows "Shut Down Windows" dialog, the one Alt+F4 opens on the desktop.

use windows::Win32::{
    System::Com::{CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_ALL, COINIT_APARTMENTTHREADED},
    UI::Shell::{IShellDispatch, Shell},
};

/// Asks the shell to show the dialog. Runs on a thread of its own, because the shell object
/// wants a single-threaded apartment and the caller is a window event handler.
pub(crate) fn show() {
    std::thread::spawn(|| {
        if let Err(error) = show_in_apartment() {
            eprintln!("failed to open the shut down dialog: {error}");
        }
    });
}

fn show_in_apartment() -> windows::core::Result<()> {
    // SAFETY: CoInitializeEx takes no pointers here. This is a fresh thread, and the success is
    // balanced by the CoUninitialize below.
    unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) }.ok()?;
    let result = ask_shell();
    // SAFETY: pairs the successful CoInitializeEx above, on the same thread.
    unsafe { CoUninitialize() };
    result
}

/// The shell object is released on return, before the caller uninitializes COM.
fn ask_shell() -> windows::core::Result<()> {
    // SAFETY: COM is initialized on this thread; Shell and IShellDispatch are the matching class
    // and interface, and no outer object is passed.
    let shell: IShellDispatch = unsafe { CoCreateInstance(&Shell, None, CLSCTX_ALL) }?;
    // SAFETY: `shell` is a live interface used on the thread that created it.
    unsafe { shell.ShutdownWindows() }
}
