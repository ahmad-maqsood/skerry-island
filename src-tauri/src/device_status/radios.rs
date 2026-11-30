//! The Wi-Fi and Bluetooth radios, through the Windows Runtime radio API: the same switches as
//! Windows' own quick settings, read and set without elevation.

use serde::{Deserialize, Serialize};
use windows::Devices::Radios::{Radio, RadioAccessStatus, RadioKind, RadioState};

use crate::win32;

/// Which radio a switch is for. Mirrored by `RadioToggle` in `src/features/quick-controls/api.ts`.
#[derive(Debug, Clone, Copy, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum RadioToggle {
    Wifi,
    Bluetooth,
}

impl RadioToggle {
    fn kind(self) -> RadioKind {
        match self {
            Self::Wifi => RadioKind::WiFi,
            Self::Bluetooth => RadioKind::Bluetooth,
        }
    }

    fn label(self) -> &'static str {
        match self {
            Self::Wifi => "Wi-Fi",
            Self::Bluetooth => "Bluetooth",
        }
    }
}

/// Whether each radio is on; `None` where the PC has no such radio or Windows will not say.
/// Mirrored by `RadioStates` in `src/features/quick-controls/api.ts`.
#[derive(Debug, Clone, Copy, Default, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct RadioStates {
    pub wifi: Option<bool>,
    pub bluetooth: Option<bool>,
}

/// `Some(true)` for a radio that is on, `Some(false)` for one that is off; anything else (disabled
/// by the hardware, unknown) is not something a switch can show.
fn on_or_off(state: RadioState) -> Option<bool> {
    if state == RadioState::On {
        Some(true)
    } else if state == RadioState::Off {
        Some(false)
    } else {
        None
    }
}

fn all_radios() -> Result<Vec<Radio>, String> {
    let operation = Radio::GetRadiosAsync().map_err(|error| format!("Failed to start reading the radios: {error}"))?;
    let radios = pollster::block_on(operation).map_err(|error| format!("Failed to read the radios: {error}"))?;
    Ok(radios.into_iter().collect())
}

/// The state of the first radio of `kind`.
fn state_of(radios: &[Radio], kind: RadioKind) -> Option<bool> {
    radios
        .iter()
        .find(|radio| radio.Kind().is_ok_and(|found| found == kind))
        .and_then(|radio| radio.State().ok())
        .and_then(on_or_off)
}

pub(super) fn states() -> Result<RadioStates, String> {
    let _apartment = win32::com::WinRtApartment::multithreaded()
        .map_err(|error| format!("Failed to initialize Windows Runtime apartment: {error}"))?;
    let radios = all_radios()?;
    Ok(RadioStates {
        wifi: state_of(&radios, RadioKind::WiFi),
        bluetooth: state_of(&radios, RadioKind::Bluetooth),
    })
}

/// Why Windows refused to change a radio, in words for the person using the island.
fn refusal(toggle: RadioToggle, status: RadioAccessStatus) -> String {
    let name = toggle.label();
    if status == RadioAccessStatus::DeniedByUser {
        format!("Windows blocked {name} control for apps. Allow it in Settings → Privacy & security → Radios.")
    } else if status == RadioAccessStatus::DeniedBySystem {
        format!("Windows does not let this app change {name}.")
    } else {
        format!("Windows did not change {name}.")
    }
}

/// Switches every radio of the kind on or off.
pub(super) fn set(toggle: RadioToggle, on: bool) -> Result<(), String> {
    let _apartment = win32::com::WinRtApartment::multithreaded()
        .map_err(|error| format!("Failed to initialize Windows Runtime apartment: {error}"))?;
    let radios = all_radios()?;
    let wanted = if on { RadioState::On } else { RadioState::Off };
    let mut changed = false;
    for radio in radios.iter().filter(|radio| radio.Kind().is_ok_and(|found| found == toggle.kind())) {
        let operation = radio
            .SetStateAsync(wanted)
            .map_err(|error| format!("Failed to switch {}: {error}", toggle.label()))?;
        let status = pollster::block_on(operation)
            .map_err(|error| format!("Failed to switch {}: {error}", toggle.label()))?;
        if status != RadioAccessStatus::Allowed {
            return Err(refusal(toggle, status));
        }
        changed = true;
    }
    if changed {
        Ok(())
    } else {
        Err(format!("This PC has no {} radio.", toggle.label()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_on_and_off_are_something_a_switch_can_show() {
        assert_eq!(on_or_off(RadioState::On), Some(true));
        assert_eq!(on_or_off(RadioState::Off), Some(false));
        assert_eq!(on_or_off(RadioState::Disabled), None);
        assert_eq!(on_or_off(RadioState::Unknown), None);
    }

    #[test]
    fn a_blocked_radio_says_where_to_allow_it() {
        assert!(refusal(RadioToggle::Wifi, RadioAccessStatus::DeniedByUser).contains("Privacy"));
        assert!(refusal(RadioToggle::Bluetooth, RadioAccessStatus::Unspecified).contains("Bluetooth"));
    }
}
