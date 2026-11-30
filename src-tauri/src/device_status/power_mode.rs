//! Windows' power mode slider (Settings → System → Power & battery → Power mode), which Windows
//! keeps as an "overlay" on top of the active power plan.

use serde::{Deserialize, Serialize};

use crate::win32::power::{active_power_overlay, set_power_overlay};

/// The three positions of the slider. Mirrored by `PowerMode` in `src/features/quick-controls/api.ts`.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum PowerMode {
    /// "Best power efficiency".
    Efficiency,
    /// "Balanced": no overlay at all.
    Balanced,
    /// "Best performance" (a PC that stops at "Better performance" reads as this too).
    Performance,
}

// The overlay GUIDs powercfg names OVERLAY_SCHEME_MIN, _NONE, _HIGH and _MAX.
const EFFICIENCY_OVERLAY: u128 = 0x961c_c777_2547_4f9d_8174_7d86_181b_8a7a;
const BALANCED_OVERLAY: u128 = 0;
const BETTER_PERFORMANCE_OVERLAY: u128 = 0x3af9_b8d9_7c97_431d_ad78_34a8_bfea_439f;
const BEST_PERFORMANCE_OVERLAY: u128 = 0xded5_74b5_45a0_4f42_8737_4634_5c09_c238;

impl PowerMode {
    fn overlay(self) -> u128 {
        match self {
            Self::Efficiency => EFFICIENCY_OVERLAY,
            Self::Balanced => BALANCED_OVERLAY,
            Self::Performance => BEST_PERFORMANCE_OVERLAY,
        }
    }

    fn from_overlay(overlay: u128) -> Option<Self> {
        match overlay {
            EFFICIENCY_OVERLAY => Some(Self::Efficiency),
            BALANCED_OVERLAY => Some(Self::Balanced),
            BETTER_PERFORMANCE_OVERLAY | BEST_PERFORMANCE_OVERLAY => Some(Self::Performance),
            _ => None,
        }
    }
}

/// The mode in effect; `None` without a power mode setting, or on an overlay of the PC maker's own.
pub(super) fn current() -> Option<PowerMode> {
    active_power_overlay().and_then(PowerMode::from_overlay)
}

pub(super) fn set(mode: PowerMode) -> Result<(), String> {
    set_power_overlay(mode.overlay())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_mode_reads_back_from_its_own_overlay() {
        for mode in [PowerMode::Efficiency, PowerMode::Balanced, PowerMode::Performance] {
            assert_eq!(PowerMode::from_overlay(mode.overlay()), Some(mode));
        }
    }

    #[test]
    fn better_performance_counts_as_performance_and_unknown_overlays_as_none() {
        assert_eq!(PowerMode::from_overlay(BETTER_PERFORMANCE_OVERLAY), Some(PowerMode::Performance));
        assert_eq!(PowerMode::from_overlay(0x1234), None);
    }

    #[test]
    fn the_overlay_guids_keep_their_published_digits() {
        assert_eq!(
            windows::core::GUID::from_u128(EFFICIENCY_OVERLAY),
            windows::core::GUID::from_values(0x961c_c777, 0x2547, 0x4f9d, [0x81, 0x74, 0x7d, 0x86, 0x18, 0x1b, 0x8a, 0x7a]),
        );
    }
}
