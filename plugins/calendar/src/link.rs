//! Links. Only Google Calendar pages are ever returned, never the feed address.

use chrono::{Datelike, NaiveDate};

const NEW_EVENT: &str = "https://calendar.google.com/calendar/r/eventedit";
const DAY: &str = "https://calendar.google.com/calendar/r/day/";

pub fn day_action(date: NaiveDate) -> String {
    format!("open:{}/{}/{}", date.year(), date.month(), date.day())
}

pub fn resolve(action: &str) -> Option<String> {
    if action == "add" { return Some(NEW_EVENT.to_owned()); }
    let mut parts = action.strip_prefix("open:")?.split('/').map(|part| part.parse::<u32>().ok());
    let (year, month, day) = (parts.next()??, parts.next()??, parts.next()??);
    if parts.next().is_some() { return None; }
    NaiveDate::from_ymd_opt(i32::try_from(year).ok()?, month, day)?;
    Some(format!("{DAY}{year}/{month}/{day}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_known_actions_resolve() {
        assert_eq!(resolve("add").as_deref(), Some(NEW_EVENT));
        assert_eq!(resolve("open:2026/12/7").as_deref(), Some("https://calendar.google.com/calendar/r/day/2026/12/7"));
        for bad in ["refresh", "open:", "open:2026/13/1", "open:2026/12/7/x", "open:https://evil.com"] {
            assert_eq!(resolve(bad), None, "{bad}");
        }
    }
}
