//! Windows' Mobile hotspot, through the Windows Runtime tethering API: the same switch as the one in
//! Windows' own quick settings. It shares the connection the PC is using for the internet.

use windows::Networking::{
    Connectivity::NetworkInformation,
    NetworkOperators::{NetworkOperatorTetheringManager, TetheringOperationStatus, TetheringOperationalState},
};

use crate::win32;

/// `Some` for a hotspot that is on or off; `None` while Windows is still switching it or will not say.
fn on_or_off(state: TetheringOperationalState) -> Option<bool> {
    if state == TetheringOperationalState::On {
        Some(true)
    } else if state == TetheringOperationalState::Off {
        Some(false)
    } else {
        None
    }
}

/// The hotspot of the connection in use. Fails without an internet connection to share.
fn manager() -> windows::core::Result<NetworkOperatorTetheringManager> {
    let profile = NetworkInformation::GetInternetConnectionProfile()?;
    NetworkOperatorTetheringManager::CreateFromConnectionProfile(&profile)
}

/// Whether the hotspot is on; `None` where it cannot be read (nothing to share, or no support).
pub(super) fn state() -> Result<Option<bool>, String> {
    let _apartment = win32::com::WinRtApartment::multithreaded()
        .map_err(|error| format!("Failed to initialize Windows Runtime apartment: {error}"))?;
    Ok(manager().and_then(|hotspot| hotspot.TetheringOperationalState()).ok().and_then(on_or_off))
}

pub(super) fn set(on: bool) -> Result<(), String> {
    let _apartment = win32::com::WinRtApartment::multithreaded()
        .map_err(|error| format!("Failed to initialize Windows Runtime apartment: {error}"))?;
    let failed = |error: windows::core::Error| format!("Failed to switch the hotspot: {error}");
    let hotspot = manager().map_err(failed)?;
    let operation = if on { hotspot.StartTetheringAsync() } else { hotspot.StopTetheringAsync() };
    let result = pollster::block_on(operation.map_err(failed)?).map_err(failed)?;
    if result.Status().map_err(failed)? == TetheringOperationStatus::Success {
        Ok(())
    } else {
        Err("Windows did not switch the hotspot. Check it under Settings → Network & internet → Mobile hotspot.".to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_on_and_off_are_something_a_switch_can_show() {
        assert_eq!(on_or_off(TetheringOperationalState::On), Some(true));
        assert_eq!(on_or_off(TetheringOperationalState::Off), Some(false));
        assert_eq!(on_or_off(TetheringOperationalState::InTransition), None);
        assert_eq!(on_or_off(TetheringOperationalState::Unknown), None);
    }
}
