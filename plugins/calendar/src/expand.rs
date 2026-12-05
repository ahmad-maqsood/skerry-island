//! Turns events, repeating or not, into the occurrences that fall inside a window of time.

use crate::ics::{instant_in, stamp, Event, Stamp, Zone};
use chrono::{DateTime, Duration, TimeZone, Utc};
use std::collections::HashSet;

#[derive(Clone, Debug, PartialEq)]
pub struct Occurrence {
    pub uid: String,
    pub title: String,
    pub location: String,
    pub start_ms: i64,
    pub end_ms: i64,
    pub all_day: bool,
}

/// The rule is walked on the event's own wall clock (written as if it were UTC), so a weekly
/// 15:00 stays at 15:00 across clock changes. An `UNTIL` therefore has to be rewritten to match.
fn wall_rule<Z: TimeZone>(rule: &str, start: Stamp, local: &Z) -> String {
    rule.split(';').map(|part| {
        let Some(value) = part.strip_prefix("UNTIL=") else { return part.to_owned() };
        let Some(until) = stamp(value, None) else { return part.to_owned() };
        let wall = if until.all_day {
            until.wall + Duration::seconds(86_399)
        } else if until.zone == Zone::Utc {
            let instant = DateTime::<Utc>::from_timestamp_millis(until.instant(local).unwrap_or(0)).unwrap_or_default();
            match start.zone {
                Zone::Utc => instant.naive_utc(),
                Zone::Named(zone) => instant.with_timezone(&zone).naive_local(),
                Zone::Local => instant.with_timezone(local).naive_local(),
            }
        } else {
            until.wall
        };
        format!("UNTIL={}Z", wall.format("%Y%m%dT%H%M%S"))
    }).collect::<Vec<_>>().join(";")
}

/// Wall-clock starts of a repeating event between `from` and `to`.
fn repeats<Z: TimeZone>(event: &Event, rule: &str, from: i64, to: i64, local: &Z) -> Vec<Stamp> {
    // Two days of slack covers the gap between any wall clock and UTC.
    let slack = Duration::days(2);
    let (Some(from), Some(to)) = (DateTime::<Utc>::from_timestamp_millis(from), DateTime::<Utc>::from_timestamp_millis(to)) else { return Vec::new() };
    let text = format!("DTSTART:{}Z\nRRULE:{}", event.start.wall.format("%Y%m%dT%H%M%S"), wall_rule(rule, event.start, local));
    let Ok(set) = text.parse::<rrule::RRuleSet>() else { return Vec::new() };
    let set = set.after((from - slack).with_timezone(&rrule::Tz::UTC)).before((to + slack).with_timezone(&rrule::Tz::UTC));
    set.all(500).dates.into_iter().map(|date| Stamp { wall: date.naive_utc(), ..event.start }).collect()
}

/// Occurrences that have not ended at `from` and start before `to`, soonest first.
pub fn occurrences<Z: TimeZone>(events: &[Event], from: i64, to: i64, local: &Z) -> Vec<Occurrence> {
    let replaced: HashSet<(&str, i64)> = events.iter()
        .filter_map(|event| Some((event.uid.as_str(), event.replaces?.instant(local)?)))
        .collect();
    let mut found = Vec::new();
    for event in events.iter().filter(|event| !event.cancelled) {
        let starts = match &event.rule {
            Some(rule) if event.replaces.is_none() => {
                let mut starts = repeats(event, rule, from - event.length.num_milliseconds(), to, local);
                starts.extend(event.extra.iter().copied());
                starts
            }
            _ => std::iter::once(event.start).chain(event.extra.iter().copied()).collect(),
        };
        let skipped: HashSet<i64> = event.skipped.iter().filter_map(|stamp| stamp.instant(local)).collect();
        let mut seen = HashSet::new();
        for start in starts {
            let Some(start_ms) = start.instant(local) else { continue };
            let end = Stamp { wall: start.wall + event.length, ..start };
            let end_ms = if start.all_day { instant_in(local, end.wall) } else { end.instant(local) }.unwrap_or(start_ms);
            let replaced = event.replaces.is_none() && replaced.contains(&(event.uid.as_str(), start_ms));
            if replaced || skipped.contains(&start_ms) || !seen.insert(start_ms) || start_ms > to || end_ms.max(start_ms + 60_000) <= from { continue; }
            found.push(Occurrence { uid: event.uid.clone(), title: event.title.clone(), location: event.location.clone(),
                                    start_ms, end_ms, all_day: start.all_day });
        }
    }
    found.sort_by(|a, b| (a.start_ms, &a.uid).cmp(&(b.start_ms, &b.uid)));
    found
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ics::parse;

    fn at(text: &str) -> i64 { stamp(text, None).unwrap().instant(&Utc).unwrap() }

    fn expand(body: &str, from: &str, to: &str) -> Vec<Occurrence> {
        let events = parse(&format!("BEGIN:VCALENDAR\n{body}\nEND:VCALENDAR"), &Utc).unwrap();
        occurrences(&events, at(from), at(to), &Utc)
    }

    const WEEKLY: &str = "BEGIN:VEVENT\nUID:w\nSUMMARY:Class\nDTSTART;TZID=Asia/Karachi:20260907T150000\nDTEND;TZID=Asia/Karachi:20260907T160000\nRRULE:FREQ=WEEKLY;UNTIL=20261221T100000Z\nEXDATE;TZID=Asia/Karachi:20261214T150000\nEND:VEVENT";

    #[test]
    fn weekly_events_respect_exclusions_and_until() {
        let starts: Vec<i64> = expand(WEEKLY, "20261201T000000Z", "20270115T000000Z").iter().map(|o| o.start_ms).collect();
        assert_eq!(starts, [at("20261207T100000Z"), at("20261221T100000Z")]);
    }

    #[test]
    fn a_moved_occurrence_replaces_the_original() {
        let moved = format!("{WEEKLY}\nBEGIN:VEVENT\nUID:w\nSUMMARY:Moved\nRECURRENCE-ID;TZID=Asia/Karachi:20261207T150000\nDTSTART;TZID=Asia/Karachi:20261208T090000\nEND:VEVENT");
        let found = expand(&moved, "20261207T000000Z", "20261209T000000Z");
        assert_eq!(found.len(), 1);
        assert_eq!((found[0].title.as_str(), found[0].start_ms), ("Moved", at("20261208T040000Z")));
    }

    #[test]
    fn wall_time_holds_across_a_clock_change() {
        let body = "BEGIN:VEVENT\nUID:d\nDTSTART;TZID=Europe/London:20261024T090000\nRRULE:FREQ=DAILY;COUNT=3\nEND:VEVENT";
        let starts: Vec<i64> = expand(body, "20261023T000000Z", "20261030T000000Z").iter().map(|o| o.start_ms).collect();
        assert_eq!(starts, [at("20261024T080000Z"), at("20261025T090000Z"), at("20261026T090000Z")]);
    }

    #[test]
    fn all_day_repeats_and_ongoing_events() {
        let body = "BEGIN:VEVENT\nUID:b\nDTSTART;VALUE=DATE:20201206\nRRULE:FREQ=YEARLY;UNTIL=20301206\nEND:VEVENT";
        let found = expand(body, "20261206T120000Z", "20261210T000000Z");
        assert_eq!(found.len(), 1);
        assert!(found[0].all_day);
        assert_eq!(found[0].start_ms, at("20261206T000000Z"));
    }

    #[test]
    fn cancelled_and_finished_events_are_left_out() {
        let body = "BEGIN:VEVENT\nUID:c\nDTSTART:20261207T100000Z\nSTATUS:CANCELLED\nEND:VEVENT\nBEGIN:VEVENT\nUID:o\nDTSTART:20261201T100000Z\nDTEND:20261201T110000Z\nEND:VEVENT";
        assert!(expand(body, "20261206T000000Z", "20261210T000000Z").is_empty());
    }
}
