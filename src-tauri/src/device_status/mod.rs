//! What happens to the PC's devices, for the island's pop-ups: Bluetooth devices connecting,
//! airplane mode switching and Caps Lock being switched on or off. The frontend polls these commands and announces what changed.
//! It also holds the switches of the island's Controls page: the Wi-Fi and Bluetooth radios, the Mobile hotspot, Battery Saver, Night light, the power mode,
//! and the Windows Settings pages that have no switch of their own to reach.

mod airplane;
mod battery_saver;
mod bluetooth;
mod hotspot;
mod night_light;
mod power_mode;
mod radios;

use battery_saver::BatterySaverState;
use bluetooth::BluetoothDeviceInfo;
use power_mode::PowerMode;
use radios::{RadioStates, RadioToggle};
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

/// The Bluetooth devices (classic and low energy) that are connected right now, by name.
#[tauri::command]
pub async fn get_connected_bluetooth_devices() -> Result<Vec<BluetoothDeviceInfo>, String> {
    tauri::async_runtime::spawn_blocking(bluetooth::connected_devices)
        .await
        .map_err(|error| format!("Failed to join the Bluetooth task: {error}"))?
}

/// Whether airplane mode is on; `None` on a PC that has no setting for it.
#[tauri::command]
pub async fn get_airplane_mode() -> Result<Option<bool>, String> {
    Ok(airplane::airplane_mode())
}

/// Whether Caps Lock is on right now (the keyboard light).
#[tauri::command]
pub async fn get_caps_lock() -> Result<bool, String> {
    Ok(crate::win32::input::is_caps_lock_on())
}

/// Whether the Wi-Fi and Bluetooth radios are on.
#[tauri::command]
pub async fn get_radio_states() -> Result<RadioStates, String> {
    tauri::async_runtime::spawn_blocking(radios::states)
        .await
        .map_err(|error| format!("Failed to join the radio task: {error}"))?
}

/// Switches the Wi-Fi or the Bluetooth radio on or off.
#[tauri::command]
pub async fn set_radio_state(kind: RadioToggle, on: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || radios::set(kind, on))
        .await
        .map_err(|error| format!("Failed to join the radio task: {error}"))?
}

/// Whether the Mobile hotspot is on; `None` where it cannot be read.
#[tauri::command]
pub async fn get_hotspot_state() -> Result<Option<bool>, String> {
    tauri::async_runtime::spawn_blocking(hotspot::state)
        .await
        .map_err(|error| format!("Failed to join the hotspot task: {error}"))?
}

#[tauri::command]
pub async fn set_hotspot_state(on: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || hotspot::set(on))
        .await
        .map_err(|error| format!("Failed to join the hotspot task: {error}"))?
}

/// Whether Battery Saver is on and can be switched now; `None` on a PC without a battery.
#[tauri::command]
pub async fn get_battery_saver() -> Result<Option<BatterySaverState>, String> {
    Ok(battery_saver::state())
}

#[tauri::command]
pub async fn set_battery_saver(on: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || battery_saver::set(on))
        .await
        .map_err(|error| format!("Failed to join the Battery Saver task: {error}"))?
}

/// Whether Night light is on; `None` where it cannot be switched here.
#[tauri::command]
pub async fn get_night_light() -> Result<Option<bool>, String> {
    Ok(night_light::state())
}

#[tauri::command]
pub async fn set_night_light(on: bool) -> Result<(), String> {
    night_light::set(on)
}

/// The power mode in effect; `None` on a PC without the setting.
#[tauri::command]
pub async fn get_power_mode() -> Result<Option<PowerMode>, String> {
    tauri::async_runtime::spawn_blocking(power_mode::current)
        .await
        .map_err(|error| format!("Failed to join the power mode task: {error}"))
}

#[tauri::command]
pub async fn set_power_mode(mode: PowerMode) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || power_mode::set(mode))
        .await
        .map_err(|error| format!("Failed to join the power mode task: {error}"))?
}

/// The Windows Settings pages the Controls page can open, by the names the frontend uses.
fn settings_uri(page: &str) -> Option<&'static str> {
    match page {
        "nightLight" => Some("ms-settings:nightlight"),
        "hotspot" => Some("ms-settings:network-mobilehotspot"),
        "batterySaver" => Some("ms-settings:batterysaver"),
        _ => None,
    }
}

/// Opens a page of Windows Settings for something the island cannot switch itself.
/// Only the pages listed in `settings_uri` open.
#[tauri::command]
pub async fn open_windows_settings(app: AppHandle, page: String) -> Result<(), String> {
    let uri = settings_uri(&page).ok_or_else(|| format!("There is no Windows Settings page called {page}."))?;
    app.opener()
        .open_url(uri, None::<&str>)
        .map_err(|error| format!("Failed to open Windows Settings: {error}"))
}

macro_rules! tauri_commands {
    ($next:ident [$($done:tt)*] $($rest:tt)*) => {
        $next!([$($done)*
            crate::device_status::get_connected_bluetooth_devices,
            crate::device_status::get_airplane_mode,
            crate::device_status::get_caps_lock,
            crate::device_status::get_radio_states,
            crate::device_status::set_radio_state,
            crate::device_status::get_hotspot_state,
            crate::device_status::set_hotspot_state,
            crate::device_status::get_battery_saver,
            crate::device_status::set_battery_saver,
            crate::device_status::get_night_light,
            crate::device_status::set_night_light,
            crate::device_status::get_power_mode,
            crate::device_status::set_power_mode,
            crate::device_status::open_windows_settings,
        ] $($rest)*)
    };
}
pub(crate) use tauri_commands;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_listed_settings_pages_open() {
        assert_eq!(settings_uri("nightLight"), Some("ms-settings:nightlight"));
        assert_eq!(settings_uri("hotspot"), Some("ms-settings:network-mobilehotspot"));
        assert_eq!(settings_uri("calc.exe"), None);
    }
}
