//! The Bluetooth flyout of the Controls tab: the devices Windows has paired, the ones nearby that
//! can be paired, and pairing, connecting and removing one. Windows shows its own prompt where a
//! device asks for a code to be confirmed. Windows' Runtime API has no way to disconnect a device
//! and keep it paired, so there is none here.

use serde::Serialize;
use std::{thread, time::Duration};
use windows::{
    core::HSTRING,
    Devices::{
        Bluetooth::{BluetoothCacheMode, BluetoothConnectionStatus, BluetoothDevice, BluetoothLEDevice},
        Enumeration::{DeviceInformation, DevicePairingResultStatus, DeviceUnpairingResultStatus},
    },
};

use super::bluetooth;
use crate::win32;

/// A Bluetooth device. Mirrored by `BluetoothDeviceEntry` in `src/features/quick-controls/networks/types.ts`.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BluetoothDeviceEntry {
    pub id: String,
    pub name: String,
    pub paired: bool,
    pub connected: bool,
}

/// Low energy devices have ids that start with this; classic ones with `Bluetooth#`.
const LOW_ENERGY_PREFIX: &str = "BluetoothLE#";

/// How long a connect waits for the device to come up.
const CONNECT_WAIT: Duration = Duration::from_secs(8);
const CONNECT_STEP: Duration = Duration::from_millis(400);

fn apartment() -> Result<win32::com::WinRtApartment, String> {
    win32::com::WinRtApartment::multithreaded().map_err(|error| format!("Failed to initialize Windows Runtime apartment: {error}"))
}

/// `(id, name)` of every device the selector finds.
fn find(selector: windows::core::Result<HSTRING>) -> Result<Vec<(String, String)>, String> {
    let selector = selector.map_err(|error| format!("Failed to build the Bluetooth query: {error}"))?;
    let operation = DeviceInformation::FindAllAsyncAqsFilter(&selector)
        .map_err(|error| format!("Failed to start reading Bluetooth devices: {error}"))?;
    let devices = pollster::block_on(operation).map_err(|error| format!("Failed to read Bluetooth devices: {error}"))?;
    Ok(devices
        .into_iter()
        .filter_map(|device| Some((device.Id().ok()?.to_string(), device.Name().ok()?.to_string())))
        .collect())
}

/// The devices of both kinds for one pairing state. One kind failing (no low energy radio, say) does
/// not hide the other; an error comes back only when nothing could be read at all.
fn find_both(paired: bool) -> Result<Vec<(String, String)>, String> {
    let mut found = Vec::new();
    let mut failure = None;
    for selector in [BluetoothDevice::GetDeviceSelectorFromPairingState(paired), BluetoothLEDevice::GetDeviceSelectorFromPairingState(paired)] {
        match find(selector) {
            Ok(devices) => found.extend(devices),
            Err(error) => failure = Some(error),
        }
    }
    match failure {
        Some(error) if found.is_empty() => Err(error),
        _ => Ok(found),
    }
}

/// The devices with a name, one per name (a device can show up as both classic and low energy, the
/// first seen is kept), named ones in name order. `connected_names` are lower case.
fn entries(found: Vec<(String, String)>, paired: bool, connected_names: &[String]) -> Vec<BluetoothDeviceEntry> {
    let mut named: Vec<BluetoothDeviceEntry> = Vec::new();
    for (id, name) in found {
        let name = name.trim();
        if name.is_empty() || named.iter().any(|device| device.name.eq_ignore_ascii_case(name)) {
            continue;
        }
        let connected = paired && connected_names.iter().any(|connected| connected == &name.to_lowercase());
        named.push(BluetoothDeviceEntry { id, name: name.to_string(), paired, connected });
    }
    named.sort_by(|a, b| b.connected.cmp(&a.connected).then(a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    named
}

fn connected_names() -> Vec<String> {
    bluetooth::connected_devices()
        .map(|devices| devices.into_iter().map(|device| device.name.to_lowercase()).collect())
        .unwrap_or_default()
}

/// The devices Windows has paired, the connected ones first.
pub(super) fn paired() -> Result<Vec<BluetoothDeviceEntry>, String> {
    let _apartment = apartment()?;
    Ok(entries(find_both(true)?, true, &connected_names()))
}

/// The devices nearby that are not paired. Windows looks for a few seconds, so this is slow.
pub(super) fn nearby() -> Result<Vec<BluetoothDeviceEntry>, String> {
    let _apartment = apartment()?;
    let paired_names: Vec<String> = find_both(true).unwrap_or_default().into_iter().map(|(_, name)| name.trim().to_lowercase()).collect();
    let found = find_both(false)?
        .into_iter()
        .filter(|(_, name)| !paired_names.contains(&name.trim().to_lowercase()))
        .collect();
    Ok(entries(found, false, &[]))
}

fn information(id: &str) -> Result<DeviceInformation, String> {
    let operation = DeviceInformation::CreateFromIdAsync(&HSTRING::from(id)).map_err(|error| format!("Failed to reach the device: {error}"))?;
    pollster::block_on(operation).map_err(|error| format!("Failed to reach the device: {error}"))
}

/// Why a pairing did not happen, in words for the person.
fn pairing_failure(status: DevicePairingResultStatus) -> String {
    let reason = if status == DevicePairingResultStatus::NotReadyToPair {
        "The device is not ready to pair. Put it in pairing mode and try again."
    } else if status == DevicePairingResultStatus::AuthenticationTimeout {
        "Pairing timed out. Confirm the code on both devices when asked."
    } else if status == DevicePairingResultStatus::AuthenticationFailure || status == DevicePairingResultStatus::AuthenticationNotAllowed {
        "The device refused the code."
    } else if status == DevicePairingResultStatus::ConnectionRejected {
        "The device turned the pairing down."
    } else if status == DevicePairingResultStatus::TooManyConnections {
        "The device has too many connections. Disconnect it from another one first."
    } else if status == DevicePairingResultStatus::NoSupportedProfiles {
        "Windows has nothing it can use this device for."
    } else {
        "Windows could not pair with the device."
    };
    reason.to_string()
}

/// Pairs with a device found nearby. Windows' own prompt shows where the device needs a code confirmed.
pub(super) fn pair(id: &str) -> Result<(), String> {
    let _apartment = apartment()?;
    let pairing = information(id)?.Pairing().map_err(|error| format!("Failed to reach the device: {error}"))?;
    if pairing.IsPaired().unwrap_or(false) {
        return Ok(());
    }
    if !pairing.CanPair().unwrap_or(false) {
        return Err("This device cannot be paired from here.".to_string());
    }
    let operation = pairing.PairAsync().map_err(|error| format!("Failed to start pairing: {error}"))?;
    let result = pollster::block_on(operation).map_err(|error| format!("Pairing failed: {error}"))?;
    let status = result.Status().map_err(|error| format!("Pairing failed: {error}"))?;
    if status == DevicePairingResultStatus::Paired || status == DevicePairingResultStatus::AlreadyPaired {
        Ok(())
    } else {
        Err(pairing_failure(status))
    }
}

/// Removes a device: Windows forgets it, and it has to be paired again to be used.
pub(super) fn forget(id: &str) -> Result<(), String> {
    let _apartment = apartment()?;
    let pairing = information(id)?.Pairing().map_err(|error| format!("Failed to reach the device: {error}"))?;
    let operation = pairing.UnpairAsync().map_err(|error| format!("Failed to remove the device: {error}"))?;
    let result = pollster::block_on(operation).map_err(|error| format!("Failed to remove the device: {error}"))?;
    let status = result.Status().map_err(|error| format!("Failed to remove the device: {error}"))?;
    if status == DeviceUnpairingResultStatus::Unpaired || status == DeviceUnpairingResultStatus::AlreadyUnpaired {
        Ok(())
    } else {
        Err("Windows could not remove the device.".to_string())
    }
}

/// Waits for the device to report itself connected; `status` reads its state.
fn wait_connected(status: impl Fn() -> bool) -> bool {
    let mut waited = Duration::ZERO;
    while waited < CONNECT_WAIT {
        if status() {
            return true;
        }
        thread::sleep(CONNECT_STEP);
        waited += CONNECT_STEP;
    }
    false
}

/// Asks a paired device to connect, by reading its services without the cache, which makes Windows
/// open a link to it. A device that is off or out of reach stays disconnected.
pub(super) fn connect(id: &str, name: &str) -> Result<(), String> {
    let _apartment = apartment()?;
    let handle = HSTRING::from(id);
    let connected = if id.starts_with(LOW_ENERGY_PREFIX) {
        let device = pollster::block_on(BluetoothLEDevice::FromIdAsync(&handle).map_err(|error| format!("Failed to reach the device: {error}"))?)
            .map_err(|error| format!("Failed to reach the device: {error}"))?;
        if let Ok(operation) = device.GetGattServicesWithCacheModeAsync(BluetoothCacheMode::Uncached) {
            let _ = pollster::block_on(operation);
        }
        wait_connected(|| device.ConnectionStatus().is_ok_and(|status| status == BluetoothConnectionStatus::Connected))
    } else {
        let device = pollster::block_on(BluetoothDevice::FromIdAsync(&handle).map_err(|error| format!("Failed to reach the device: {error}"))?)
            .map_err(|error| format!("Failed to reach the device: {error}"))?;
        if let Ok(operation) = device.GetRfcommServicesWithCacheModeAsync(BluetoothCacheMode::Uncached) {
            let _ = pollster::block_on(operation);
        }
        wait_connected(|| device.ConnectionStatus().is_ok_and(|status| status == BluetoothConnectionStatus::Connected))
    };
    if connected {
        Ok(())
    } else {
        Err(format!("Windows could not connect to {name}. Make sure it is switched on and close by."))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pair(id: &str, name: &str) -> (String, String) {
        (id.to_string(), name.to_string())
    }

    #[test]
    fn unnamed_devices_are_left_out_and_a_name_counts_once() {
        let found = vec![pair("classic", " Buds "), pair("le", "buds"), pair("x", "  ")];
        let devices = entries(found, true, &[]);
        assert_eq!(devices, vec![BluetoothDeviceEntry { id: "classic".into(), name: "Buds".into(), paired: true, connected: false }]);
    }

    #[test]
    fn connected_devices_come_first_and_only_paired_ones_can_be_connected() {
        let found = vec![pair("1", "Mouse"), pair("2", "Buds")];
        let connected = vec!["mouse".to_string()];
        let paired_devices = entries(found.clone(), true, &connected);
        assert_eq!(paired_devices[0].name, "Mouse");
        assert!(paired_devices[0].connected && !paired_devices[1].connected);
        assert!(entries(found, false, &connected).iter().all(|device| !device.connected));
    }

    #[test]
    fn a_failed_pairing_says_what_to_do() {
        assert!(pairing_failure(DevicePairingResultStatus::NotReadyToPair).contains("pairing mode"));
        assert!(pairing_failure(DevicePairingResultStatus::HardwareFailure).contains("could not pair"));
    }
}
