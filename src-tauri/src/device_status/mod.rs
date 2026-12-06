//! What happens to the PC's devices, for the island's pop-ups: Bluetooth devices connecting,
//! airplane mode switching and Caps Lock being switched on or off. The frontend polls these commands and announces what changed.
//! It also holds the switches of the island's Controls page: the Wi-Fi and Bluetooth radios, Battery Saver, Night light, the power mode,
//! dark mode, the microphone's mute, keeping the PC awake, and the one-press actions (screenshot,
//! screen off, lock). Every one acts at once: none sends the user to Windows Settings.

mod airplane;
mod battery_saver;
mod bluetooth;
mod bluetooth_pairing;
mod dark_mode;
mod keep_awake;
mod microphone;
mod night_light;
mod power_mode;
mod radios;
mod wifi_networks;

use battery_saver::BatterySaverState;
use bluetooth::BluetoothDeviceInfo;
use bluetooth_pairing::BluetoothDeviceEntry;
use power_mode::PowerMode;
use radios::{RadioStates, RadioToggle};
use wifi_networks::WifiNetwork;
use serde::Deserialize;
use std::{thread, time::Duration};
use tauri::{AppHandle, WebviewWindow};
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

/// The Wi-Fi networks in range. With `rescan` the adapter looks again first; ask again a couple of seconds later for the new list.
#[tauri::command]
pub async fn list_wifi_networks(rescan: bool) -> Result<Vec<WifiNetwork>, String> {
    tauri::async_runtime::spawn_blocking(move || wifi_networks::list(rescan))
        .await
        .map_err(|error| format!("Failed to join the Wi-Fi task: {error}"))?
}

/// Opens Windows' Location privacy page: Windows 11 only shows Wi-Fi networks to apps while it is on.
#[tauri::command]
pub fn open_location_settings(app: tauri::AppHandle) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    app.opener()
        .open_url("ms-settings:privacy-location", None::<&str>)
        .map_err(|error| format!("Failed to open the Windows location settings: {error}"))
}

/// Connects to a network: a saved one needs no password, a new secured one needs `password`.
#[tauri::command]
pub async fn connect_wifi_network(ssid: String, password: Option<String>) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || wifi_networks::connect(&ssid, password.as_deref()))
        .await
        .map_err(|error| format!("Failed to join the Wi-Fi task: {error}"))?
}

#[tauri::command]
pub async fn disconnect_wifi() -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(wifi_networks::disconnect)
        .await
        .map_err(|error| format!("Failed to join the Wi-Fi task: {error}"))?
}

/// Removes a saved network, so Windows forgets it and its password.
#[tauri::command]
pub async fn forget_wifi_network(ssid: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || wifi_networks::forget(&ssid))
        .await
        .map_err(|error| format!("Failed to join the Wi-Fi task: {error}"))?
}

/// The Bluetooth devices Windows has paired, the connected ones first.
#[tauri::command]
pub async fn list_paired_bluetooth_devices() -> Result<Vec<BluetoothDeviceEntry>, String> {
    tauri::async_runtime::spawn_blocking(bluetooth_pairing::paired)
        .await
        .map_err(|error| format!("Failed to join the Bluetooth task: {error}"))?
}

/// The unpaired Bluetooth devices nearby. Windows looks for a few seconds first.
#[tauri::command]
pub async fn scan_nearby_bluetooth_devices() -> Result<Vec<BluetoothDeviceEntry>, String> {
    tauri::async_runtime::spawn_blocking(bluetooth_pairing::nearby)
        .await
        .map_err(|error| format!("Failed to join the Bluetooth task: {error}"))?
}

#[tauri::command]
pub async fn pair_bluetooth_device(id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || bluetooth_pairing::pair(&id))
        .await
        .map_err(|error| format!("Failed to join the Bluetooth task: {error}"))?
}

#[tauri::command]
pub async fn connect_bluetooth_device(id: String, name: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || bluetooth_pairing::connect(&id, &name))
        .await
        .map_err(|error| format!("Failed to join the Bluetooth task: {error}"))?
}

/// Removes a paired device: Windows forgets it.
#[tauri::command]
pub async fn forget_bluetooth_device(id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || bluetooth_pairing::forget(&id))
        .await
        .map_err(|error| format!("Failed to join the Bluetooth task: {error}"))?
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

/// Whether Windows is in dark mode; `None` where it keeps no theme choice.
#[tauri::command]
pub async fn get_dark_mode() -> Result<Option<bool>, String> {
    Ok(dark_mode::state())
}

#[tauri::command]
pub async fn set_dark_mode(on: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || dark_mode::set(on))
        .await
        .map_err(|error| format!("Failed to join the dark mode task: {error}"))?
}

/// Whether the microphone is muted; `None` on a PC without one.
#[tauri::command]
pub async fn get_mic_mute() -> Result<Option<bool>, String> {
    tauri::async_runtime::spawn_blocking(microphone::muted)
        .await
        .map_err(|error| format!("Failed to join the microphone task: {error}"))?
}

#[tauri::command]
pub async fn set_mic_mute(muted: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || microphone::set_muted(muted))
        .await
        .map_err(|error| format!("Failed to join the microphone task: {error}"))?
}

/// Ends keeping the PC awake as Skerry quits or Windows shuts down, so it never carries over.
pub(crate) fn shutdown() {
    let _ = keep_awake::set(false);
}

/// Whether Skerry is keeping the PC awake.
#[tauri::command]
pub async fn get_keep_awake() -> Result<bool, String> {
    Ok(keep_awake::is_on())
}

#[tauri::command]
pub async fn set_keep_awake(on: bool) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || keep_awake::set(on))
        .await
        .map_err(|error| format!("Failed to join the keep awake task: {error}"))?
}

/// What the Screenshot, Screen off and Lock tiles do. Mirrored by `SessionAction` in `src/features/quick-controls/types.ts`.
#[derive(Debug, Clone, Copy, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum SessionAction {
    /// Opens Windows' own capture overlay (what Windows key + Shift + S opens).
    Screenshot,
    ScreenOff,
    Lock,
}

const CAPTURE_OVERLAY_URI: &str = "ms-screenclip:";

/// How long after the click the display is switched off: the mouse settling would wake it at once.
const SCREEN_OFF_DELAY: Duration = Duration::from_millis(700);

#[tauri::command]
pub async fn run_session_action(app: AppHandle, window: WebviewWindow, action: SessionAction) -> Result<(), String> {
    match action {
        SessionAction::Screenshot => app
            .opener()
            .open_url(CAPTURE_OVERLAY_URI, None::<&str>)
            .map_err(|error| format!("Failed to start a screenshot: {error}")),
        SessionAction::Lock => {
            crate::win32::session_actions::lock().map_err(|error| format!("Failed to lock the PC: {error}"))
        }
        SessionAction::ScreenOff => {
            let handle = window.hwnd().map_err(|error| format!("Failed to reach the island window: {error}"))?.0 as isize;
            tauri::async_runtime::spawn_blocking(move || {
                thread::sleep(SCREEN_OFF_DELAY);
                crate::win32::session_actions::turn_display_off(windows::Win32::Foundation::HWND(handle as *mut _))
                    .map_err(|error| format!("Failed to turn the screen off: {error}"))
            })
            .await
            .map_err(|error| format!("Failed to join the screen task: {error}"))?
        }
    }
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

macro_rules! tauri_commands {
    ($next:ident [$($done:tt)*] $($rest:tt)*) => {
        $next!([$($done)*
            crate::device_status::get_connected_bluetooth_devices,
            crate::device_status::get_airplane_mode,
            crate::device_status::get_caps_lock,
            crate::device_status::get_radio_states,
            crate::device_status::set_radio_state,
            crate::device_status::list_wifi_networks,
            crate::device_status::open_location_settings,
            crate::device_status::connect_wifi_network,
            crate::device_status::disconnect_wifi,
            crate::device_status::forget_wifi_network,
            crate::device_status::list_paired_bluetooth_devices,
            crate::device_status::scan_nearby_bluetooth_devices,
            crate::device_status::pair_bluetooth_device,
            crate::device_status::connect_bluetooth_device,
            crate::device_status::forget_bluetooth_device,
            crate::device_status::get_battery_saver,
            crate::device_status::set_battery_saver,
            crate::device_status::get_night_light,
            crate::device_status::set_night_light,
            crate::device_status::get_power_mode,
            crate::device_status::set_power_mode,
            crate::device_status::get_dark_mode,
            crate::device_status::set_dark_mode,
            crate::device_status::get_mic_mute,
            crate::device_status::set_mic_mute,
            crate::device_status::get_keep_awake,
            crate::device_status::set_keep_awake,
            crate::device_status::run_session_action,
        ] $($rest)*)
    };
}
pub(crate) use tauri_commands;
