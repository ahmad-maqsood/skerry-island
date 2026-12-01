//! Muting the microphone: the default capture endpoints' own mute, so every app hears silence.

use crate::win32::{
    audio::{AudioDevices, OutputVolume},
    com::ComApartment,
};

fn with_microphones<T>(run: impl FnOnce(&[OutputVolume]) -> Result<T, String>) -> Result<T, String> {
    let _apartment = ComApartment::multithreaded().map_err(|error| format!("Failed to initialize COM: {error}"))?;
    // The interfaces are dropped before the apartment: locals drop in reverse order.
    let microphones = AudioDevices::open()
        .and_then(|devices| devices.default_microphones())
        .map_err(|error| format!("Failed to open the microphone: {error}"))?;
    run(&microphones)
}

/// Muted only when every default microphone is; `None` without a microphone.
fn all_muted(muted: &[bool]) -> Option<bool> {
    (!muted.is_empty()).then(|| muted.iter().all(|muted| *muted))
}

pub(super) fn muted() -> Result<Option<bool>, String> {
    with_microphones(|microphones| {
        let states = microphones
            .iter()
            .map(OutputVolume::muted)
            .collect::<windows::core::Result<Vec<_>>>()
            .map_err(|error| format!("Failed to read the microphone: {error}"))?;
        Ok(all_muted(&states))
    })
}

pub(super) fn set_muted(muted: bool) -> Result<(), String> {
    with_microphones(|microphones| {
        if microphones.is_empty() {
            return Err("This PC has no microphone.".to_string());
        }
        microphones
            .iter()
            .try_for_each(|microphone| microphone.set_muted(muted))
            .map_err(|error| format!("Failed to mute the microphone: {error}"))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_open_microphone_means_not_muted_and_none_means_no_tile() {
        assert_eq!(all_muted(&[true, true]), Some(true));
        assert_eq!(all_muted(&[true, false]), Some(false));
        assert_eq!(all_muted(&[]), None);
    }
}
