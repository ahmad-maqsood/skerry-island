//! What the plugin publishes: upcoming events as sessions, due reminders as notifications.

use crate::{expand::Occurrence, link};
use chrono::{DateTime, Duration, TimeZone, Utc};
use serde_json::{json, Value};
use skerry_plugin_sdk::session;

/// The island shows 8 sessions per plugin.
const MAX_SESSIONS: usize = 8;
const MAX_NOTIFICATIONS: usize = 20;
const APP_NAME: &str = "Calendar";
const SOURCE_ID: &str = "calendar";
const HOUR_MS: i64 = 3_600_000;

#[derive(Clone, Copy, Debug)]
pub struct Options {
    pub lead_ms: i64,
    pub all_day: bool,
    /// Hold the island out from the start of a timed event until it is marked seen.
    pub hold: bool,
}

/// How long an event that was never marked seen keeps asking, if it is shorter than this.
pub const HOLD_MS: i64 = 12 * 3_600_000;

fn local_time<Z: TimeZone>(ms: i64, zone: &Z) -> chrono::NaiveDateTime {
    DateTime::<Utc>::from_timestamp_millis(ms).unwrap_or_default().with_timezone(zone).naive_local()
}

fn when<Z: TimeZone>(item: &Occurrence, now: i64, zone: &Z) -> String {
    let start = local_time(item.start_ms, zone);
    let today = local_time(now, zone).date();
    let day = if start.date() == today { "Today".to_owned() }
        else if start.date() == today + Duration::days(1) { "Tomorrow".to_owned() }
        else { start.format("%a %-d %b").to_string() };
    if item.all_day { return format!("{day}, all day"); }
    if item.end_ms <= item.start_ms { return format!("{day}, {}", start.format("%H:%M")); }
    format!("{day}, {} to {}", start.format("%H:%M"), local_time(item.end_ms, zone).format("%H:%M"))
}

/// A short, stable id for one occurrence (FNV-1a over the event's own id, plus its start).
fn key(item: &Occurrence) -> String {
    let hash = item.uid.bytes().chain(item.title.bytes())
        .fold(0xcbf2_9ce4_8422_2325u64, |hash, byte| (hash ^ u64::from(byte)).wrapping_mul(0x100_0000_01b3));
    format!("{hash:016x}-{}", item.start_ms)
}

/// When the reminder for an occurrence falls due, if it gets one.
fn due(item: &Occurrence, options: Options) -> Option<i64> {
    if !item.all_day { return Some(item.start_ms - options.lead_ms); }
    options.all_day.then_some(item.start_ms + 9 * HOUR_MS)
}

/// `items` must be sorted soonest first. Ones that ended within [`HOLD_MS`] of their start only hold.
pub fn publish_data<Z: TimeZone>(items: &[Occurrence], options: Options, now: i64, zone: &Z) -> Value {
    let mut sessions = Vec::new();
    let mut notifications = Vec::new();
    let mut ids = std::collections::HashSet::new();
    for item in items {
        let id = key(item);
        if !ids.insert(id.clone()) { continue; }
        let title = if item.title.is_empty() { "(No title)" } else { item.title.as_str() };
        let mut detail = when(item, now, zone);
        if !item.location.is_empty() { detail = format!("{detail} · {}", item.location); }
        let action = link::day_action(local_time(item.start_ms, zone).date());
        let ended = item.end_ms.max(item.start_ms + 60_000) <= now;
        if !ended && sessions.len() < MAX_SESSIONS {
            let status = if item.start_ms <= now { "running" } else { "waiting" };
            sessions.push(session(&format!("event-{id}"), title, Some(&detail), status, item.start_ms, Some(&action)));
        }
        if notifications.len() >= MAX_NOTIFICATIONS { continue; }
        let started = options.hold && !item.all_day && item.start_ms <= now;
        let (prefix, due) = if started {
            if ended && now >= item.start_ms + HOLD_MS { continue; }
            ("start", item.start_ms)
        } else {
            match due(item, options) {
                Some(due) if due <= now && !ended => ("remind", due),
                _ => continue,
            }
        };
        let mut entry = json!({"id": format!("{prefix}-{id}"), "sourceId": SOURCE_ID, "appName": APP_NAME, "icon": "calendar",
                               "title": title, "body": detail, "receivedAt": due, "action": action});
        // Only sent when set: older versions of Skerry reject fields they do not know.
        if started { entry["persistent"] = Value::Bool(true); }
        // A reminder that came due while the PC was off still pops up at the next login, as long as the
        // event has not happened yet (an all-day event counts until its day is over).
        if !started && (item.all_day || item.start_ms > now) { entry["catchUp"] = Value::Bool(true); }
        notifications.push(entry);
    }
    json!({"quota": [], "sessions": sessions, "notifications": notifications})
}

#[cfg(test)]
mod tests {
    use super::*;

    const NOW: i64 = 1_796_637_600_000; // 2026-12-07 10:00 UTC
    const OPTIONS: Options = Options { lead_ms: 600_000, all_day: true, hold: true };

    fn item(uid: &str, start_ms: i64, all_day: bool) -> Occurrence {
        Occurrence { uid: uid.into(), title: "Class".into(), location: String::new(), start_ms, end_ms: start_ms + HOUR_MS, all_day }
    }

    /// An all-day event lasts the whole day, unlike [`item`], which lasts an hour.
    fn day(uid: &str, start_ms: i64) -> Occurrence {
        Occurrence { end_ms: start_ms + 24 * HOUR_MS, ..item(uid, start_ms, true) }
    }

    #[test]
    fn reminders_appear_only_once_due() {
        let data = publish_data(&[item("a", NOW + 300_000, false), item("b", NOW + 3 * HOUR_MS, false)], OPTIONS, NOW, &Utc);
        assert_eq!(data["sessions"].as_array().unwrap().len(), 2);
        assert_eq!(data["notifications"].as_array().unwrap().len(), 1);
        assert_eq!(data["notifications"][0]["receivedAt"], NOW - 300_000);
        assert_eq!(data["notifications"][0]["body"], "Today, 10:05 to 11:05");
        assert_eq!(data["sessions"][0]["action"], "open:2026/12/7");
    }

    #[test]
    fn all_day_reminders_start_at_nine_and_can_be_off() {
        let items = [day("a", NOW - 10 * HOUR_MS)];
        assert_eq!(publish_data(&items, OPTIONS, NOW, &Utc)["notifications"].as_array().unwrap().len(), 1);
        let off = Options { all_day: false, ..OPTIONS };
        assert!(publish_data(&items, off, NOW, &Utc)["notifications"].as_array().unwrap().is_empty());
    }

    #[test]
    fn a_started_event_is_held_even_after_a_short_end() {
        let data = publish_data(&[item("a", NOW - 2 * HOUR_MS, false)], OPTIONS, NOW, &Utc);
        assert!(data["sessions"].as_array().unwrap().is_empty());
        assert_eq!(data["notifications"][0]["persistent"], true);
        assert!(data["notifications"][0]["id"].as_str().unwrap().starts_with("start-"));
        let off = Options { hold: false, ..OPTIONS };
        assert!(publish_data(&[item("a", NOW - 2 * HOUR_MS, false)], off, NOW, &Utc)["notifications"].as_array().unwrap().is_empty());
    }

    #[test]
    fn a_reminder_missed_while_the_pc_was_off_still_pops_up_for_an_event_not_yet_started() {
        // Reminder fell due 40 minutes ago (lead of one day); the event starts in 20 minutes.
        let day_before = Options { lead_ms: 24 * HOUR_MS, ..OPTIONS };
        let data = publish_data(&[item("a", NOW + 1_200_000, false)], day_before, NOW, &Utc);
        assert_eq!(data["notifications"][0]["catchUp"], true);
        assert!(data["notifications"][0].get("persistent").is_none());
        // An all-day event keeps asking through its day, once its 9:00 reminder is due.
        let all_day = publish_data(&[day("b", NOW - 10 * HOUR_MS)], OPTIONS, NOW, &Utc);
        assert_eq!(all_day["notifications"][0]["catchUp"], true);
        // A timed event that already started is held instead, and a running one with hold off is not caught up.
        let started = publish_data(&[item("c", NOW - HOUR_MS / 2, false)], OPTIONS, NOW, &Utc);
        assert!(started["notifications"][0].get("catchUp").is_none());
        let off = Options { hold: false, ..OPTIONS };
        let running = publish_data(&[item("c", NOW - HOUR_MS / 2, false)], off, NOW, &Utc);
        assert!(running["notifications"][0].get("catchUp").is_none());
    }

    #[test]
    fn sessions_are_the_soonest_eight() {
        let items: Vec<_> = (0..12).map(|i| item(&i.to_string(), NOW + (i + 1) * HOUR_MS, false)).collect();
        let data = publish_data(&items, OPTIONS, NOW, &Utc);
        let sessions = data["sessions"].as_array().unwrap();
        assert_eq!(sessions.len(), 8);
        assert_eq!(sessions[0]["updatedAt"], NOW + HOUR_MS);
    }
}
