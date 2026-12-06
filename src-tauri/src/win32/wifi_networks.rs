//! Windows Native Wifi (WLAN) calls behind the island's Wi-Fi flyout: the networks in range,
//! saving a profile, connecting, disconnecting and forgetting a network. The first Wi-Fi adapter is
//! used; a PC with two is rare enough that picking between them is left out.

use std::ffi::c_void;

use windows::core::{GUID, PCWSTR};
use windows::Win32::NetworkManagement::WiFi::{
    dot11_BSS_type_infrastructure, wlan_connection_mode_profile, WlanConnect, WlanDeleteProfile, WlanDisconnect,
    WlanEnumInterfaces, WlanFreeMemory, WlanGetAvailableNetworkList, WlanScan, WlanSetProfile,
    WLAN_AVAILABLE_NETWORK_CONNECTED, WLAN_AVAILABLE_NETWORK_HAS_PROFILE, WLAN_AVAILABLE_NETWORK_LIST,
    WLAN_CONNECTION_PARAMETERS, WLAN_INTERFACE_INFO_LIST,
};

use super::wifi::WlanHandle;

/// `WLAN_PROFILE_USER`: the profile belongs to the current user, which needs no elevation.
const WLAN_PROFILE_USER: u32 = 2;

/// What the Wi-Fi calls fail with when Windows refuses to show networks to this app. Since Windows 11
/// 24H2 it does so unless Location is on for desktop apps. Mirrored by `WIFI_LOCATION_DENIED` in
/// `src/features/quick-controls/networks/api.ts`, which turns it into a hint with a button.
pub(crate) const LOCATION_DENIED: &str = "wifi-location-denied";

/// `ERROR_ACCESS_DENIED`.
const ACCESS_DENIED: u32 = 5;

/// A network the adapter can see. The auth and cipher numbers are Windows' own
/// (`DOT11_AUTH_ALGORITHM`, `DOT11_CIPHER_ALGORITHM`); the layer above names them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct AvailableNetwork {
    pub ssid: String,
    pub signal_percent: u32,
    pub secured: bool,
    pub auth_algorithm: i32,
    pub cipher_algorithm: i32,
    pub connected: bool,
    /// The name of the saved profile, when Windows has one for this network.
    pub profile: Option<String>,
}

/// What a failed call says to the person, from the Win32 code.
fn describe(code: u32, doing: &str) -> String {
    match code {
        5 => format!("Windows would not let Skerry {doing}."),
        1062 => "The Windows WLAN service is not running.".to_string(),
        1168 => format!("Windows could not find that network to {doing}."),
        _ => format!("Windows reported error {code} while trying to {doing}."),
    }
}

/// A session with the first Wi-Fi adapter.
struct Adapter {
    handle: WlanHandle,
    guid: GUID,
}

impl Adapter {
    fn open() -> Result<Self, String> {
        let handle = WlanHandle::open().map_err(|code| describe(code, "reach the Wi-Fi adapter"))?;
        let mut raw_list: *mut WLAN_INTERFACE_INFO_LIST = std::ptr::null_mut();
        // SAFETY: handle.0 is an open session and raw_list receives an allocated interface list.
        let status = unsafe { WlanEnumInterfaces(handle.0, None, &mut raw_list) };
        if status != 0 || raw_list.is_null() {
            return Err(describe(status, "list the Wi-Fi adapters"));
        }
        // SAFETY: raw_list points to a valid WLAN_INTERFACE_INFO_LIST; the first entry is read only
        // when dwNumberOfItems says there is one, and the list is freed right after.
        let guid = unsafe {
            let list = &*raw_list;
            let first = if list.dwNumberOfItems > 0 { Some(list.InterfaceInfo[0].InterfaceGuid) } else { None };
            WlanFreeMemory(raw_list as *const c_void);
            first
        };
        match guid {
            Some(guid) => Ok(Self { handle, guid }),
            None => Err("This PC has no Wi-Fi adapter.".to_string()),
        }
    }
}

/// UTF-16 with the closing nul the API expects.
fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(Some(0)).collect()
}

/// Asks the adapter to look for networks again. It answers at once; the results show in the list a
/// moment later. A refusal is not worth reporting: the list is still the last scan.
pub(crate) fn scan() -> Result<(), String> {
    let adapter = Adapter::open()?;
    // SAFETY: the session and the interface GUID are valid for the call; the optional arguments are None.
    let status = unsafe { WlanScan(adapter.handle.0, &adapter.guid, None, None, None) };
    if status == 0 {
        Ok(())
    } else {
        Err(describe(status, "search for networks"))
    }
}

/// The networks in range (the last scan's), one entry per BSS type that is infrastructure; the
/// caller folds repeats of one name.
pub(crate) fn available_networks() -> Result<Vec<AvailableNetwork>, String> {
    let adapter = Adapter::open()?;
    let mut raw_list: *mut WLAN_AVAILABLE_NETWORK_LIST = std::ptr::null_mut();
    // SAFETY: the session and the interface GUID are valid; raw_list receives an allocated list.
    let status = unsafe { WlanGetAvailableNetworkList(adapter.handle.0, &adapter.guid, 0, None, &mut raw_list) };
    if status == ACCESS_DENIED {
        return Err(LOCATION_DENIED.to_string());
    }
    if status != 0 || raw_list.is_null() {
        return Err(describe(status, "list the networks"));
    }
    let mut found = Vec::new();
    // SAFETY: raw_list points to a valid WLAN_AVAILABLE_NETWORK_LIST whose Network array holds
    // dwNumberOfItems entries; everything needed is copied out before the list is freed.
    unsafe {
        let list = &*raw_list;
        let items = std::slice::from_raw_parts(list.Network.as_ptr(), list.dwNumberOfItems as usize);
        for item in items {
            if item.dot11BssType != dot11_BSS_type_infrastructure {
                continue;
            }
            let ssid_len = (item.dot11Ssid.uSSIDLength as usize).min(32);
            let ssid = String::from_utf8_lossy(&item.dot11Ssid.ucSSID[..ssid_len]).to_string();
            let name_len = item.strProfileName.iter().position(|unit| *unit == 0).unwrap_or(item.strProfileName.len());
            let profile = String::from_utf16_lossy(&item.strProfileName[..name_len]);
            let has_profile = item.dwFlags & WLAN_AVAILABLE_NETWORK_HAS_PROFILE != 0 && !profile.is_empty();
            found.push(AvailableNetwork {
                ssid,
                signal_percent: item.wlanSignalQuality.min(100),
                secured: item.bSecurityEnabled.as_bool(),
                auth_algorithm: item.dot11DefaultAuthAlgorithm.0,
                cipher_algorithm: item.dot11DefaultCipherAlgorithm.0,
                connected: item.dwFlags & WLAN_AVAILABLE_NETWORK_CONNECTED != 0,
                profile: has_profile.then_some(profile),
            });
        }
        WlanFreeMemory(raw_list as *const c_void);
    }
    Ok(found)
}

/// Saves (or replaces) a connection profile for the current user.
pub(crate) fn set_profile(xml: &str) -> Result<(), String> {
    let adapter = Adapter::open()?;
    let xml = wide(xml);
    let mut reason = 0u32;
    // SAFETY: the session and GUID are valid; xml is a nul-terminated UTF-16 string that outlives
    // the call; the all-user security string is null; reason receives a code.
    let status = unsafe {
        WlanSetProfile(adapter.handle.0, &adapter.guid, WLAN_PROFILE_USER, PCWSTR(xml.as_ptr()), PCWSTR::null(), true, None, &mut reason)
    };
    if status == 0 {
        Ok(())
    } else {
        Err(describe(status, "save the network"))
    }
}

/// Starts connecting with a saved profile. Windows answers at once; whether it worked shows in the
/// connection status a moment later.
pub(crate) fn connect_profile(name: &str) -> Result<(), String> {
    let adapter = Adapter::open()?;
    let name = wide(name);
    let parameters = WLAN_CONNECTION_PARAMETERS {
        wlanConnectionMode: wlan_connection_mode_profile,
        strProfile: PCWSTR(name.as_ptr()),
        pDot11Ssid: std::ptr::null_mut(),
        pDesiredBssidList: std::ptr::null_mut(),
        dot11BssType: dot11_BSS_type_infrastructure,
        dwFlags: 0,
    };
    // SAFETY: the session and GUID are valid; parameters points to a filled structure whose profile
    // name is a nul-terminated string that outlives the call.
    let status = unsafe { WlanConnect(adapter.handle.0, &adapter.guid, &parameters, None) };
    if status == 0 {
        Ok(())
    } else {
        Err(describe(status, "connect"))
    }
}

pub(crate) fn disconnect() -> Result<(), String> {
    let adapter = Adapter::open()?;
    // SAFETY: the session and the interface GUID are valid for the call.
    let status = unsafe { WlanDisconnect(adapter.handle.0, &adapter.guid, None) };
    if status == 0 {
        Ok(())
    } else {
        Err(describe(status, "disconnect"))
    }
}

/// Removes a saved profile, so Windows forgets the network and its password.
pub(crate) fn delete_profile(name: &str) -> Result<(), String> {
    let adapter = Adapter::open()?;
    let name = wide(name);
    // SAFETY: the session and GUID are valid; name is a nul-terminated UTF-16 string that outlives the call.
    let status = unsafe { WlanDeleteProfile(adapter.handle.0, &adapter.guid, PCWSTR(name.as_ptr()), None) };
    if status == 0 {
        Ok(())
    } else {
        Err(describe(status, "forget the network"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wide_text_ends_with_a_nul() {
        assert_eq!(wide("Ab"), vec![65, 98, 0]);
        assert_eq!(wide(""), vec![0]);
    }

    #[test]
    fn known_codes_are_put_in_words() {
        assert!(describe(1062, "connect").contains("WLAN service"));
        assert!(describe(5, "forget the network").contains("forget the network"));
        assert!(describe(9999, "connect").contains("9999"));
    }
}
