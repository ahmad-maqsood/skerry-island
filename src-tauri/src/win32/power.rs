//! Safe wrapper for battery power status via Win32 GetSystemPowerStatus.

use std::sync::OnceLock;

use windows::{
    core::{s, w, GUID},
    Win32::{
        Foundation::{LocalFree, HLOCAL},
        System::{
            LibraryLoader::{GetProcAddress, LoadLibraryExW, LOAD_LIBRARY_SEARCH_SYSTEM32},
            Power::{
                GetSystemPowerStatus, PowerGetActiveScheme, PowerReadDCValueIndex, PowerSetActiveScheme,
                PowerWriteDCValueIndex, SYSTEM_POWER_STATUS,
            },
        },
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

// powercfg's SUB_ENERGYSAVER and ESBATTTHRESHOLD: the battery percentage at which Battery Saver
// turns itself on.
const ENERGY_SAVER_SUBGROUP: GUID = GUID::from_u128(0xde83_0923_a562_41af_a086_e3a2_c6ba_d2da);
const SAVER_THRESHOLD_SETTING: GUID = GUID::from_u128(0xe696_53ca_cf7f_4f05_aa73_cb83_3fa9_0ad4);

/// The GUID of the power plan in use.
fn active_scheme() -> Result<GUID, String> {
    let mut scheme: *mut GUID = std::ptr::null_mut();
    // SAFETY: `scheme` is a live local that receives a pointer Windows allocates.
    let status = unsafe { PowerGetActiveScheme(None, &mut scheme) };
    if status.0 != 0 || scheme.is_null() {
        return Err(format!("Windows did not report the power plan (error {}).", status.0));
    }
    // SAFETY: on success `scheme` points to one GUID, which is copied before the memory is freed.
    let guid = unsafe { *scheme };
    // SAFETY: the memory was allocated by PowerGetActiveScheme, which asks for LocalFree.
    unsafe { LocalFree(Some(HLOCAL(scheme.cast()))) };
    Ok(guid)
}

/// The battery percentage at which Battery Saver turns on, on the plan in use (0 never, 100 always).
pub(crate) fn battery_saver_threshold() -> Result<u32, String> {
    let scheme = active_scheme()?;
    let mut percent = 0u32;
    // SAFETY: every GUID pointer refers to a live value, and `percent` is a writable u32.
    let status = unsafe {
        PowerReadDCValueIndex(None, Some(&scheme), Some(&ENERGY_SAVER_SUBGROUP), Some(&SAVER_THRESHOLD_SETTING), &mut percent)
    };
    if status == 0 {
        Ok(percent)
    } else {
        Err(format!("Windows did not report the Battery Saver setting (error {status})."))
    }
}

/// Sets that percentage and applies the plan again, so Windows acts on it at once.
pub(crate) fn set_battery_saver_threshold(percent: u32) -> Result<(), String> {
    let scheme = active_scheme()?;
    // SAFETY: every GUID pointer refers to a live value for the length of the call.
    let status = unsafe {
        PowerWriteDCValueIndex(None, &scheme, Some(&ENERGY_SAVER_SUBGROUP), Some(&SAVER_THRESHOLD_SETTING), percent)
    };
    if status != 0 {
        return Err(format!("Windows did not change Battery Saver (error {status})."));
    }
    // SAFETY: `scheme` is a live local naming the plan already in use.
    let applied = unsafe { PowerSetActiveScheme(None, Some(&scheme)) };
    if applied.0 == 0 {
        Ok(())
    } else {
        Err(format!("Windows did not apply Battery Saver (error {}).", applied.0))
    }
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
