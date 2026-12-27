//! The Controls page's Do not disturb switch: Windows' own, so it agrees with the notification
//! centre. "On" is any profile but the unrestricted one (Windows 10 also has "Alarms only").

use crate::win32::{com::ComApartment, quiet_hours};

const OFF_PROFILE: &str = "Microsoft.QuietHoursProfile.Unrestricted";
/// What Windows 11's own switch turns on.
const ON_PROFILE: &str = "Microsoft.QuietHoursProfile.PriorityOnly";

fn is_on(profile: &str) -> Option<bool> {
    (!profile.is_empty()).then(|| profile != OFF_PROFILE)
}

/// Whether Do not disturb is on; `None` where it cannot be read here.
pub(super) fn state() -> Option<bool> {
    let _apartment = ComApartment::multithreaded().ok()?;
    is_on(&quiet_hours::selected_profile().ok()?)
}

pub(super) fn set(on: bool) -> Result<(), String> {
    let _apartment = ComApartment::multithreaded()
        .map_err(|error| format!("Failed to initialize COM: {error}"))?;
    quiet_hours::select_profile(if on { ON_PROFILE } else { OFF_PROFILE })
        .map_err(|error| format!("Windows did not let Skerry switch Do not disturb: {error}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_profile_but_the_unrestricted_one_is_on() {
        assert_eq!(is_on(OFF_PROFILE), Some(false));
        assert_eq!(is_on(ON_PROFILE), Some(true));
        assert_eq!(is_on("Microsoft.QuietHoursProfile.AlarmsOnly"), Some(true));
        assert_eq!(is_on(""), None);
    }
}
