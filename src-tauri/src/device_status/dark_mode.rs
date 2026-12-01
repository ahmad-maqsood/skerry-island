//! Windows' dark mode, for apps and for Windows itself (Settings → Personalization → Colors),
//! which Windows keeps as two registry values and has no API for.

use windows::Win32::System::Registry::HKEY_CURRENT_USER;

use crate::win32::{registry, session_actions};

const PERSONALIZE_KEY: &str = r"SOFTWARE\Microsoft\Windows\CurrentVersion\Themes\Personalize";
const APPS_VALUE: &str = "AppsUseLightTheme";
const SYSTEM_VALUE: &str = "SystemUsesLightTheme";

/// Whether apps are dark; `None` on a Windows that keeps no theme choice.
pub(super) fn state() -> Option<bool> {
    registry::read_dword(HKEY_CURRENT_USER, PERSONALIZE_KEY, APPS_VALUE).map(is_dark)
}

fn is_dark(uses_light_theme: u32) -> bool {
    uses_light_theme == 0
}

/// Switches apps and Windows together, then tells open windows to repaint.
pub(super) fn set(dark: bool) -> Result<(), String> {
    let uses_light_theme = u32::from(!dark);
    for value in [APPS_VALUE, SYSTEM_VALUE] {
        registry::write_dword(HKEY_CURRENT_USER, PERSONALIZE_KEY, value, uses_light_theme)
            .map_err(|error| format!("Failed to switch dark mode: {error}"))?;
    }
    session_actions::announce_theme_change();
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dark_is_the_light_theme_switched_off() {
        assert!(is_dark(0));
        assert!(!is_dark(1));
    }
}
