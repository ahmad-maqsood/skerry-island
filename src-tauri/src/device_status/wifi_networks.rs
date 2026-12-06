//! The Wi-Fi flyout of the Controls tab: the networks in range, connecting to one (with a password
//! for a new one), disconnecting and forgetting. The Windows calls are in `win32/wifi_networks.rs`;
//! this decides what each network is and what a connect has to do.

use serde::Serialize;
use std::{thread, time::Duration};

use crate::win32::{
    wifi::query_wifi_status,
    wifi_networks::{self as native, AvailableNetwork},
};

/// How a network is secured, as far as the flyout can deal with it. Mirrored by `WifiSecurity` in
/// `src/features/quick-controls/networks/types.ts`.
#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum WifiSecurity {
    /// No password.
    Open,
    /// WPA, WPA2 or WPA3 with a password.
    Personal,
    /// Company or school sign-in (802.1X): Windows asks for the details itself.
    Enterprise,
    /// Old WEP or something else the flyout does not set up.
    Unsupported,
}

/// A network in range. Mirrored by `WifiNetwork` in `src/features/quick-controls/networks/types.ts`.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WifiNetwork {
    pub ssid: String,
    pub signal: u32,
    pub security: WifiSecurity,
    pub connected: bool,
    /// Windows has a saved profile (and so the password) for it.
    pub known: bool,
}

/// `DOT11_AUTH_ALGORITHM` values.
const AUTH_OPEN: i32 = 1;
const AUTH_WPA: i32 = 3;
const AUTH_WPA_PSK: i32 = 4;
const AUTH_RSNA: i32 = 6;
const AUTH_RSNA_PSK: i32 = 7;
const AUTH_WPA3: i32 = 8;
const AUTH_WPA3_SAE: i32 = 9;
const AUTH_WPA3_ENT: i32 = 11;
/// `DOT11_CIPHER_ALGO_TKIP`.
const CIPHER_TKIP: i32 = 2;

fn security_of(network: &AvailableNetwork) -> WifiSecurity {
    if !network.secured {
        return WifiSecurity::Open;
    }
    match network.auth_algorithm {
        AUTH_WPA_PSK | AUTH_RSNA_PSK | AUTH_WPA3_SAE => WifiSecurity::Personal,
        AUTH_WPA | AUTH_RSNA | AUTH_WPA3 | AUTH_WPA3_ENT => WifiSecurity::Enterprise,
        // Open authentication with encryption switched on is WEP.
        AUTH_OPEN => WifiSecurity::Unsupported,
        _ => WifiSecurity::Unsupported,
    }
}

/// One entry per network name (a name seen on several access points keeps its strongest signal,
/// and counts as connected or saved if any of them is), hidden networks left out; the connected
/// one first, then saved ones, then by signal.
fn fold_networks(found: Vec<AvailableNetwork>) -> Vec<WifiNetwork> {
    let mut networks: Vec<WifiNetwork> = Vec::new();
    for network in found {
        let name = network.ssid.trim().to_string();
        if name.is_empty() {
            continue;
        }
        let security = security_of(&network);
        let signal = network.signal_percent;
        match networks.iter().position(|existing| existing.ssid == network.ssid) {
            Some(index) => {
                let existing = &mut networks[index];
                existing.signal = existing.signal.max(signal);
                existing.connected |= network.connected;
                existing.known |= network.profile.is_some();
            }
            None => networks.push(WifiNetwork {
                ssid: network.ssid.clone(),
                signal,
                security,
                connected: network.connected,
                known: network.profile.is_some(),
            }),
        }
    }
    networks.sort_by(|a, b| {
        b.connected.cmp(&a.connected).then(b.known.cmp(&a.known)).then(b.signal.cmp(&a.signal)).then(a.ssid.to_lowercase().cmp(&b.ssid.to_lowercase()))
    });
    networks
}

/// The networks in range. With `rescan` the adapter is asked to look again first; the list returned
/// then is still the old one, and a second call a couple of seconds later has the new.
pub(super) fn list(rescan: bool) -> Result<Vec<WifiNetwork>, String> {
    if rescan {
        let _ = native::scan();
    }
    Ok(fold_networks(native::available_networks()?))
}

fn xml_escape(text: &str) -> String {
    let mut escaped = String::with_capacity(text.len());
    for character in text.chars() {
        match character {
            '&' => escaped.push_str("&amp;"),
            '<' => escaped.push_str("&lt;"),
            '>' => escaped.push_str("&gt;"),
            '"' => escaped.push_str("&quot;"),
            '\'' => escaped.push_str("&apos;"),
            other => escaped.push(other),
        }
    }
    escaped
}

/// The profile Windows keeps for a network: its name, and for a secured one how to sign in with
/// `password`. `None` for a kind of network this flyout does not set up.
fn profile_xml(profile_name: &str, network: &AvailableNetwork, password: Option<&str>) -> Option<String> {
    let name = xml_escape(profile_name);
    let ssid = xml_escape(&network.ssid);
    let security = match (security_of(network), password) {
        (WifiSecurity::Open, _) => "<authEncryption><authentication>open</authentication><encryption>none</encryption><useOneX>false</useOneX></authEncryption>".to_string(),
        (WifiSecurity::Personal, Some(password)) => {
            let (authentication, encryption) = match network.auth_algorithm {
                AUTH_WPA3_SAE => ("WPA3SAE", "AES"),
                AUTH_WPA_PSK if network.cipher_algorithm == CIPHER_TKIP => ("WPAPSK", "TKIP"),
                AUTH_WPA_PSK => ("WPAPSK", "AES"),
                _ => ("WPA2PSK", "AES"),
            };
            format!(
                "<authEncryption><authentication>{authentication}</authentication><encryption>{encryption}</encryption><useOneX>false</useOneX></authEncryption>\
                 <sharedKey><keyType>passPhrase</keyType><protected>false</protected><keyMaterial>{}</keyMaterial></sharedKey>",
                xml_escape(password)
            )
        }
        _ => return None,
    };
    Some(format!(
        "<?xml version=\"1.0\"?><WLANProfile xmlns=\"http://www.microsoft.com/networking/WLAN/profile/v1\"><name>{name}</name>\
         <SSIDConfig><SSID><name>{ssid}</name></SSID></SSIDConfig><connectionType>ESS</connectionType><connectionMode>auto</connectionMode>\
         <MSM><security>{security}</security></MSM></WLANProfile>"
    ))
}

/// How long to wait for Windows to finish connecting before calling it a failure.
const CONNECT_WAIT: Duration = Duration::from_secs(15);
const CONNECT_STEP: Duration = Duration::from_millis(500);

fn connected_to(ssid: &str) -> bool {
    query_wifi_status().is_some_and(|status| status.ssid == ssid)
}

/// Connects to `ssid`. A saved network needs no password; a new secured one needs `password`. A
/// profile made for a connect that did not work is taken back, so a wrong password is not kept.
pub(super) fn connect(ssid: &str, password: Option<&str>) -> Result<(), String> {
    let found = native::available_networks()?;
    let network = found
        .iter()
        .find(|network| network.ssid == ssid)
        .ok_or_else(|| "That network is no longer in range.".to_string())?;
    let password = password.filter(|password| !password.is_empty());
    let saved = network.profile.clone();
    let created = match (&saved, password) {
        (Some(_), None) => None,
        _ => {
            let profile_name = saved.clone().unwrap_or_else(|| network.ssid.clone());
            let xml = match (security_of(network), password) {
                (WifiSecurity::Personal, None) => return Err("Enter the network's password.".to_string()),
                (WifiSecurity::Enterprise, _) => {
                    return Err("This network asks for a company or school sign-in. Connect to it once from Windows, then it can be used here.".to_string())
                }
                (WifiSecurity::Unsupported, _) => return Err("Skerry cannot set up this kind of network. Connect to it from Windows.".to_string()),
                _ => profile_xml(&profile_name, network, password).ok_or_else(|| "Skerry cannot set up this network.".to_string())?,
            };
            native::set_profile(&xml)?;
            Some(profile_name)
        }
    };
    let profile_name = saved.or(created).unwrap_or_else(|| network.ssid.clone());
    let started = native::connect_profile(&profile_name);
    let outcome = started.and_then(|()| {
        let mut waited = Duration::ZERO;
        while waited < CONNECT_WAIT {
            if connected_to(ssid) {
                return Ok(());
            }
            thread::sleep(CONNECT_STEP);
            waited += CONNECT_STEP;
        }
        Err(if password.is_some() {
            "Could not connect. Check the password and try again.".to_string()
        } else {
            "Could not connect. The network may be out of reach or its password may have changed.".to_string()
        })
    });
    if outcome.is_err() && network.profile.is_none() {
        let _ = native::delete_profile(&profile_name);
    }
    outcome
}

pub(super) fn disconnect() -> Result<(), String> {
    native::disconnect()
}

/// Removes the saved profile, so Windows forgets the network and its password.
pub(super) fn forget(ssid: &str) -> Result<(), String> {
    let found = native::available_networks()?;
    let profile = found
        .iter()
        .find(|network| network.ssid == ssid)
        .and_then(|network| network.profile.clone())
        .unwrap_or_else(|| ssid.to_string());
    native::delete_profile(&profile)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn network(ssid: &str, signal: u32, secured: bool, auth: i32) -> AvailableNetwork {
        AvailableNetwork {
            ssid: ssid.to_string(),
            signal_percent: signal,
            secured,
            auth_algorithm: auth,
            cipher_algorithm: 4,
            connected: false,
            profile: None,
        }
    }

    #[test]
    fn security_is_told_from_the_auth_algorithm() {
        assert_eq!(security_of(&network("a", 50, false, AUTH_OPEN)), WifiSecurity::Open);
        assert_eq!(security_of(&network("a", 50, true, AUTH_RSNA_PSK)), WifiSecurity::Personal);
        assert_eq!(security_of(&network("a", 50, true, AUTH_WPA3_SAE)), WifiSecurity::Personal);
        assert_eq!(security_of(&network("a", 50, true, AUTH_RSNA)), WifiSecurity::Enterprise);
        // Open authentication with encryption on is WEP.
        assert_eq!(security_of(&network("a", 50, true, AUTH_OPEN)), WifiSecurity::Unsupported);
    }

    #[test]
    fn a_name_seen_twice_keeps_the_strongest_signal_and_hidden_ones_are_left_out() {
        let mut saved = network("Home", 40, true, AUTH_RSNA_PSK);
        saved.profile = Some("Home".to_string());
        let folded = fold_networks(vec![network("Home", 70, true, AUTH_RSNA_PSK), saved, network("", 90, true, AUTH_RSNA_PSK)]);
        assert_eq!(folded.len(), 1);
        assert_eq!(folded[0].signal, 70);
        assert!(folded[0].known);
    }

    #[test]
    fn the_connected_network_comes_first_then_saved_then_the_strongest() {
        let mut connected = network("Office", 30, true, AUTH_RSNA_PSK);
        connected.connected = true;
        let mut saved = network("Cafe", 20, true, AUTH_RSNA_PSK);
        saved.profile = Some("Cafe".to_string());
        let order: Vec<String> = fold_networks(vec![network("Strong", 99, false, AUTH_OPEN), saved, connected])
            .into_iter()
            .map(|network| network.ssid)
            .collect();
        assert_eq!(order, ["Office", "Cafe", "Strong"]);
    }

    #[test]
    fn a_password_with_markup_in_it_is_escaped_in_the_profile() {
        let xml = profile_xml("Home", &network("Home", 50, true, AUTH_RSNA_PSK), Some("a<b>&\"c'")).unwrap_or_default();
        assert!(xml.contains("<keyMaterial>a&lt;b&gt;&amp;&quot;c&apos;</keyMaterial>"));
        assert!(xml.contains("WPA2PSK"));
    }

    #[test]
    fn a_profile_names_the_right_scheme_for_each_kind_of_network() {
        let wpa3 = profile_xml("X", &network("X", 50, true, AUTH_WPA3_SAE), Some("pw")).unwrap_or_default();
        assert!(wpa3.contains("WPA3SAE"));
        let open = profile_xml("X", &network("X", 50, false, AUTH_OPEN), None).unwrap_or_default();
        assert!(open.contains("<encryption>none</encryption>") && !open.contains("sharedKey"));
        assert!(profile_xml("X", &network("X", 50, true, AUTH_RSNA), Some("pw")).is_none());
        assert!(profile_xml("X", &network("X", 50, true, AUTH_RSNA_PSK), None).is_none());
    }
}
