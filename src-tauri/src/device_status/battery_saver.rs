//! Windows' Battery Saver. Windows has no call that switches it, so the switch moves the battery
//! percentage at which it turns itself on (what `powercfg` calls ESBATTTHRESHOLD): 100 turns it on
//! at once, and putting the earlier percentage back turns it off. That only acts on battery power.

use serde::Serialize;
use windows::Win32::System::Registry::HKEY_CURRENT_USER;

use crate::win32::{
    power::{battery_saver_threshold, query_battery_status, query_power_saving, set_battery_saver_threshold},
    registry,
};

const ALWAYS: u32 = 100;
/// Windows' own default, used when the earlier percentage is not known.
const DEFAULT_THRESHOLD: u32 = 20;
// The earlier percentage is saved, so that it comes back even after the app was restarted.
const SAVED_KEY: &str = r"Software\Skerry";
const SAVED_VALUE: &str = "BatterySaverThreshold";

/// Mirrored by `BatterySaverState` in `src/features/quick-controls/types.ts`.
#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BatterySaverState {
    pub on: bool,
    /// Only on battery power can the island switch it.
    pub can_switch: bool,
}

/// `None` on a PC without a battery.
pub(super) fn state() -> Option<BatterySaverState> {
    query_battery_status()?;
    let power = query_power_saving();
    Some(BatterySaverState { on: power.battery_saver, can_switch: power.on_battery })
}

/// The percentage to go back to: the saved one, unless it is missing or would keep the saver on.
fn threshold_to_restore(saved: Option<&str>) -> u32 {
    saved
        .and_then(|text| text.parse::<u32>().ok())
        .filter(|percent| *percent < ALWAYS)
        .unwrap_or(DEFAULT_THRESHOLD)
}

pub(super) fn set(on: bool) -> Result<(), String> {
    if !query_power_saving().on_battery {
        return Err("Battery Saver can be switched here only while the PC runs on its battery.".to_string());
    }
    if on {
        let current = battery_saver_threshold()?;
        if current < ALWAYS {
            registry::write_string(HKEY_CURRENT_USER, SAVED_KEY, SAVED_VALUE, &current.to_string())
                .map_err(|error| format!("Failed to remember the Battery Saver setting: {error}"))?;
        }
        return set_battery_saver_threshold(ALWAYS);
    }
    let restore = threshold_to_restore(registry::read_string(HKEY_CURRENT_USER, SAVED_KEY, SAVED_VALUE).as_deref());
    let percent = query_battery_status().map_or(ALWAYS, |battery| u32::from(battery.percent));
    set_battery_saver_threshold(restore)?;
    if percent <= restore {
        return Err(format!("Battery Saver stays on because the battery is at or below {restore}%. Change that in Windows' power settings."));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_earlier_percentage_comes_back_unless_it_is_unusable() {
        assert_eq!(threshold_to_restore(Some("30")), 30);
        assert_eq!(threshold_to_restore(Some("0")), 0);
        assert_eq!(threshold_to_restore(Some("100")), DEFAULT_THRESHOLD);
        assert_eq!(threshold_to_restore(Some("soon")), DEFAULT_THRESHOLD);
        assert_eq!(threshold_to_restore(None), DEFAULT_THRESHOLD);
    }
}
