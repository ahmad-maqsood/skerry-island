//! Windows' Night light. Windows has no API for it: its state is a small binary record in the
//! registry, and writing that record is what switches the light. The layout is not documented by
//! Microsoft (it was worked out by others, e.g. github.com/Maclay74/tiny-screen), so only a record
//! that looks exactly as expected is changed; anything else reads as "cannot be switched here".

use windows::Win32::System::Registry::HKEY_CURRENT_USER;

use crate::win32::registry;

const STATE_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\CloudStore\Store\DefaultAccount\Current\default$windows.data.bluelightreduction.bluelightreductionstate\windows.data.bluelightreduction.bluelightreductionstate";
const STATE_VALUE: &str = "Data";

/// The byte that says how long the record's inner part is, which tells on from off.
const STATE_AT: usize = 18;
const ON_MARK: u8 = 0x15;
const OFF_MARK: u8 = 0x13;
/// Where the two bytes that only a switched-on record has sit.
const FLAG_AT: usize = 23;
const ON_FLAG: [u8; 2] = [0x10, 0x00];
/// The bytes of the record's time stamp; Windows ignores a record whose stamp did not move.
const STAMP: std::ops::Range<usize> = 10..15;

fn is_on(data: &[u8]) -> Option<bool> {
    if data.len() <= FLAG_AT + ON_FLAG.len() {
        return None;
    }
    let flagged = data[FLAG_AT..FLAG_AT + ON_FLAG.len()] == ON_FLAG;
    match (data[STATE_AT], flagged) {
        (ON_MARK, true) => Some(true),
        (OFF_MARK, false) => Some(false),
        _ => None,
    }
}

/// The record switched to `on`, or `None` for a record of an unknown shape.
fn switched(data: &[u8], on: bool) -> Option<Vec<u8>> {
    let mut next = data.to_vec();
    if is_on(data)? == on {
        return Some(next);
    }
    if on {
        next.splice(FLAG_AT..FLAG_AT, ON_FLAG);
        next[STATE_AT] = ON_MARK;
    } else {
        next.drain(FLAG_AT..FLAG_AT + ON_FLAG.len());
        next[STATE_AT] = OFF_MARK;
    }
    if let Some(byte) = next[STAMP].iter_mut().find(|byte| **byte != u8::MAX) {
        *byte += 1;
    }
    Some(next)
}

fn record() -> Option<Vec<u8>> {
    registry::read_binary(HKEY_CURRENT_USER, STATE_KEY, STATE_VALUE)
}

/// Whether Night light is on; `None` where its record is missing or not understood.
pub(super) fn state() -> Option<bool> {
    record().as_deref().and_then(is_on)
}

pub(super) fn set(on: bool) -> Result<(), String> {
    let next = record()
        .and_then(|data| switched(&data, on))
        .ok_or_else(|| "This version of Windows keeps Night light in a way Skerry cannot switch.".to_string())?;
    registry::write_binary(HKEY_CURRENT_USER, STATE_KEY, STATE_VALUE, &next)
        .map_err(|error| format!("Failed to switch Night light: {error}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn off_record() -> Vec<u8> {
        let mut data = vec![0u8; 41];
        data[STATE_AT] = OFF_MARK;
        data[STAMP.start] = 7;
        data[FLAG_AT] = 0xca;
        data
    }

    #[test]
    fn switching_on_and_off_adds_and_removes_the_flag_and_moves_the_stamp() {
        let off = off_record();
        let on = switched(&off, true).unwrap();
        assert_eq!((on.len(), is_on(&on)), (43, Some(true)));
        assert_eq!(on[FLAG_AT + 2..], off[FLAG_AT..]);
        assert_eq!(on[STAMP.start], 8);
        let back = switched(&on, false).unwrap();
        assert_eq!((back.len(), is_on(&back)), (41, Some(false)));
        assert_eq!(back[STAMP.start], 9);
    }

    #[test]
    fn an_unknown_or_short_record_is_left_alone() {
        assert_eq!(switched(&[0u8; 10], true), None);
        assert_eq!(switched(&[0u8; 41], true), None);
    }

    #[test]
    fn a_record_already_in_the_wanted_state_is_unchanged() {
        assert_eq!(switched(&off_record(), false), Some(off_record()));
    }
}
