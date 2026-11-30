//! Safe wrapper for battery power status via Win32 GetSystemPowerStatus.

use std::sync::OnceLock;

use windows::{
    core::{s, w, GUID},
    Win32::System::{
        LibraryLoader::{GetProcAddress, LoadLibraryExW, LOAD_LIBRARY_SEARCH_SYSTEM32},
        Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS},
    },
};

/// System battery and AC line status.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct BatteryStatus {
    pub has_battery: bool,
    pub is_charging: bool,
    pub is_plugged_in: bool,
    pub percent: u8,
    pub remaining_seconds: Option<u32>,
}

/// Queries battery and power status. Returns None when no battery exists or when unreadable.
pub(crate) fn query_battery_status() -> Option<BatteryStatus> {
    let mut status = SYSTEM_POWER_STATUS::default();

    // SAFETY: GetSystemPowerStatus accepts a valid mutable pointer to a stack-allocated struct.
    let result = unsafe { GetSystemPowerStatus(&mut status) };
    if result.is_err() {
        return None;
    }

    // BatteryFlag bit 7 (128) means "No system battery", 255 indicates unknown
    if status.BatteryFlag == 128 || status.BatteryFlag == 255 {
        return None;
    }

    if status.BatteryLifePercent > 100 {
        return None;
    }

    let is_charging = (status.BatteryFlag & 8) != 0;
    let is_plugged_in = status.ACLineStatus == 1;
    let remaining_seconds = if status.BatteryLifeTime != u32::MAX && status.BatteryLifeTime > 0 {
        Some(status.BatteryLifeTime)
    } else {
        None
    };

    Some(BatteryStatus {
        has_battery: true,
        is_charging,
        is_plugged_in,
        percent: status.BatteryLifePercent,
        remaining_seconds,
    })
}

/// Whether the computer is running on its battery, and whether Windows' Battery Saver is on.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub(crate) struct PowerSaving {
    pub on_battery: bool,
    pub battery_saver: bool,
}

/// Reads the power source. A desktop computer, or a reading that fails, counts as plugged in.
pub(crate) fn query_power_saving() -> PowerSaving {
    let mut status = SYSTEM_POWER_STATUS::default();

    // SAFETY: GetSystemPowerStatus accepts a valid mutable pointer to a stack-allocated struct.
    if unsafe { GetSystemPowerStatus(&mut status) }.is_err() {
        return PowerSaving::default();
    }
    // ACLineStatus: 0 offline (on battery), 1 online, 255 unknown. SystemStatusFlag bit 0: Battery Saver on.
    PowerSaving { on_battery: status.ACLineStatus == 0, battery_saver: status.SystemStatusFlag & 1 != 0 }
}

type GetOverlayFn = unsafe extern "system" fn(*mut GUID) -> u32;
type SetOverlayFn = unsafe extern "system" fn(GUID) -> u32;

/// The two powrprof exports behind Windows' power mode slider. They are in no SDK import library,
/// so they are looked up by name, once.
struct OverlayApi {
    get: GetOverlayFn,
    set: SetOverlayFn,
}

fn overlay_api() -> Option<&'static OverlayApi> {
    static API: OnceLock<Option<OverlayApi>> = OnceLock::new();
    API.get_or_init(|| {
        // SAFETY: powrprof.dll is a system library, loaded from System32 only and kept loaded for
        // the life of the process. Each export is looked up by name and, when present, has the
        // signature of its type above (PowerGetActualOverlayScheme / PowerSetActiveOverlayScheme).
        unsafe {
            let module = LoadLibraryExW(w!("powrprof.dll"), None, LOAD_LIBRARY_SEARCH_SYSTEM32).ok()?;
            let get_proc = GetProcAddress(module, s!("PowerGetActualOverlayScheme"))?;
            let set_proc = GetProcAddress(module, s!("PowerSetActiveOverlayScheme"))?;
            let get: GetOverlayFn = std::mem::transmute(get_proc);
            let set: SetOverlayFn = std::mem::transmute(set_proc);
            Some(OverlayApi { get, set })
        }
    })
    .as_ref()
}

/// The power mode overlay in effect, as the value of its GUID. `None` where Windows has no power
/// mode slider (before Windows 10 version 1709) or the read fails.
pub(crate) fn active_power_overlay() -> Option<u128> {
    let api = overlay_api()?;
    let mut guid = GUID::zeroed();
    // SAFETY: `get` has the signature of PowerGetActualOverlayScheme and `guid` is a live local
    // it may write one GUID to.
    let status = unsafe { (api.get)(&mut guid) };
    (status == 0).then(|| guid.to_u128())
}

/// Switches the power mode overlay to the one with this GUID value.
pub(crate) fn set_power_overlay(overlay: u128) -> Result<(), String> {
    let api = overlay_api().ok_or_else(|| "This version of Windows has no power mode setting.".to_string())?;
    // SAFETY: `set` has the signature of PowerSetActiveOverlayScheme and takes the GUID by value.
    let status = unsafe { (api.set)(GUID::from_u128(overlay)) };
    if status == 0 {
        Ok(())
    } else {
        Err(format!("Windows did not change the power mode (error {status})."))
    }
}
