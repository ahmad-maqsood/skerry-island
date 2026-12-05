//! Just enough of iCalendar (RFC 5545) to read events from a calendar feed.

use chrono::{Duration, NaiveDate, NaiveDateTime, TimeZone, Utc};
use chrono_tz::Tz;

/// The clock a written time belongs to.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Zone {
    Utc,
    Named(Tz),
    /// No zone, or one this plugin does not know: the computer's own.
    Local,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Stamp {
    pub wall: NaiveDateTime,
    pub zone: Zone,
    pub all_day: bool,
}

/// The instant of a wall-clock time. A time skipped by a clock change moves an hour later.
pub fn instant_in<Z: TimeZone>(zone: &Z, wall: NaiveDateTime) -> Option<i64> {
    zone.from_local_datetime(&wall).earliest()
        .or_else(|| zone.from_local_datetime(&(wall + Duration::hours(1))).earliest())
        .map(|time| time.timestamp_millis())
}

impl Stamp {
    /// Milliseconds since the Unix epoch.
    pub fn instant<Z: TimeZone>(&self, local: &Z) -> Option<i64> {
        match self.zone {
            Zone::Utc => instant_in(&Utc, self.wall),
            Zone::Named(zone) => instant_in(&zone, self.wall),
            Zone::Local => instant_in(local, self.wall),
        }
    }
}

#[derive(Clone, Debug)]
pub struct Event {
    pub uid: String,
    pub title: String,
    pub location: String,
    pub start: Stamp,
    /// Length on the wall clock.
    pub length: Duration,
    pub rule: Option<String>,
    pub extra: Vec<Stamp>,
    pub skipped: Vec<Stamp>,
    /// Set on an event that replaces one occurrence of a repeating one.
    pub replaces: Option<Stamp>,
    pub cancelled: bool,
}

/// Joins folded lines: a line that starts with a space or tab continues the one before.
fn unfold(text: &str) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    for line in text.split('\n').map(|line| line.trim_end_matches('\r')) {
        match (line.strip_prefix([' ', '\t']), lines.last_mut()) {
            (Some(rest), Some(last)) => last.push_str(rest),
            _ => lines.push(line.to_owned()),
        }
    }
    lines
}

/// A property's parameters, as name and value.
type Params = Vec<(String, String)>;

/// Splits `NAME;PARAM=x:value`. A colon inside a quoted parameter does not end the name.
fn property(line: &str) -> Option<(String, Params, &str)> {
    let mut quoted = false;
    let colon = line.char_indices().find(|&(_, c)| {
        if c == '"' { quoted = !quoted; }
        c == ':' && !quoted
    })?.0;
    let mut parts = line[..colon].split(';');
    let name = parts.next()?.to_ascii_uppercase();
    let params = parts.filter_map(|part| part.split_once('='))
        .map(|(key, value)| (key.to_ascii_uppercase(), value.trim_matches('"').to_owned()))
        .collect();
    Some((name, params, &line[colon + 1..]))
}

fn text_value(value: &str) -> String {
    let mut out = String::new();
    let mut chars = value.chars();
    while let Some(c) = chars.next() {
        if c != '\\' { out.push(c); continue; }
        match chars.next() {
            Some('n' | 'N') => out.push(' '),
            Some(other) => out.push(other),
            None => {}
        }
    }
    out.retain(|c| !c.is_control());
    out.trim().chars().take(200).collect()
}

pub fn stamp(value: &str, zone_name: Option<&str>) -> Option<Stamp> {
    let value = value.trim();
    if value.len() == 8 {
        let wall = NaiveDate::parse_from_str(value, "%Y%m%d").ok()?.and_hms_opt(0, 0, 0)?;
        return Some(Stamp { wall, zone: Zone::Local, all_day: true });
    }
    let (value, zone) = match value.strip_suffix('Z') {
        Some(rest) => (rest, Zone::Utc),
        None => (value, zone_name.and_then(|name| name.parse().ok()).map_or(Zone::Local, Zone::Named)),
    };
    let wall = NaiveDateTime::parse_from_str(value, "%Y%m%dT%H%M%S").ok()?;
    Some(Stamp { wall, zone, all_day: false })
}

/// A duration such as `P1DT2H30M` or `P2W`.
fn duration(value: &str) -> Option<Duration> {
    let mut seconds: i64 = 0;
    let mut digits = String::new();
    for c in value.trim().strip_prefix('P')?.chars() {
        if c.is_ascii_digit() { digits.push(c); continue; }
        if c == 'T' { continue; }
        let unit = match c { 'W' => 604_800, 'D' => 86_400, 'H' => 3_600, 'M' => 60, 'S' => 1, _ => return None };
        let amount: i64 = digits.parse().ok()?;
        seconds = seconds.checked_add(amount.checked_mul(unit)?)?;
        digits.clear();
    }
    (seconds <= 366 * 86_400).then(|| Duration::seconds(seconds))
}

#[derive(Default)]
struct Draft {
    uid: String,
    title: String,
    location: String,
    start: Option<Stamp>,
    end: Option<Stamp>,
    length: Option<Duration>,
    rule: Option<String>,
    extra: Vec<Stamp>,
    skipped: Vec<Stamp>,
    replaces: Option<Stamp>,
    cancelled: bool,
}

impl Draft {
    fn finish<Z: TimeZone>(self, local: &Z) -> Option<Event> {
        let start = self.start?;
        let from_end = self.end.and_then(|end| {
            if end.zone == start.zone { return Some(end.wall - start.wall); }
            Some(Duration::milliseconds(end.instant(local)? - start.instant(local)?))
        });
        let fallback = if start.all_day { Duration::days(1) } else { Duration::zero() };
        let length = from_end.or(self.length).unwrap_or(fallback)
            .clamp(Duration::zero(), Duration::days(366));
        Some(Event { uid: self.uid, title: self.title, location: self.location, start, length, rule: self.rule,
                     extra: self.extra, skipped: self.skipped, replaces: self.replaces, cancelled: self.cancelled })
    }
}

/// Every event in the feed, or `None` when the text is not a calendar at all.
pub fn parse<Z: TimeZone>(text: &str, local: &Z) -> Option<Vec<Event>> {
    if !text.trim_start_matches('\u{feff}').trim_start().starts_with("BEGIN:VCALENDAR") { return None; }
    let mut events = Vec::new();
    let mut draft: Option<Draft> = None;
    // Depth of blocks inside an event (alarms), whose properties are not the event's.
    let mut nested = 0u32;
    for line in unfold(text) {
        let Some((name, params, value)) = property(&line) else { continue };
        if name == "BEGIN" {
            if draft.is_some() { nested += 1; } else if value == "VEVENT" { draft = Some(Draft::default()); }
            continue;
        }
        if name == "END" {
            if nested > 0 { nested -= 1; }
            else if value == "VEVENT" { events.extend(draft.take().and_then(|d| d.finish(local))); }
            continue;
        }
        let Some(event) = draft.as_mut().filter(|_| nested == 0) else { continue };
        let zone = params.iter().find(|(key, _)| key == "TZID").map(|(_, zone)| zone.as_str());
        let list = || value.split(',').filter_map(|item| stamp(item, zone)).collect::<Vec<_>>();
        match name.as_str() {
            "UID" => event.uid = value.trim().to_owned(),
            "SUMMARY" => event.title = text_value(value),
            "LOCATION" => event.location = text_value(value),
            "DTSTART" => event.start = stamp(value, zone),
            "DTEND" => event.end = stamp(value, zone),
            "DURATION" => event.length = duration(value),
            "RRULE" => event.rule = Some(value.trim().to_owned()),
            "RDATE" => event.extra.extend(list()),
            "EXDATE" => event.skipped.extend(list()),
            "RECURRENCE-ID" => event.replaces = stamp(value, zone),
            "STATUS" => event.cancelled = value.trim().eq_ignore_ascii_case("CANCELLED"),
            _ => {}
        }
    }
    Some(events)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn one(body: &str) -> Event {
        let text = format!("BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\n{body}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n");
        parse(&text, &Utc).unwrap().remove(0)
    }

    #[test]
    fn reads_folded_escaped_text_and_ignores_alarms() {
        let event = one("UID:a\r\nSUMMARY:Lab\\, part\r\n  two\r\nDTSTART:20261207T100000Z\r\nDTEND:20261207T113000Z\r\nBEGIN:VALARM\r\nSUMMARY:alarm\r\nEND:VALARM");
        assert_eq!(event.title, "Lab, part two");
        assert_eq!(event.length, Duration::minutes(90));
    }

    #[test]
    fn named_zones_are_applied() {
        let event = one("DTSTART;TZID=Asia/Karachi:20261207T150000");
        assert_eq!(event.start.instant(&Utc), stamp("20261207T100000Z", None).unwrap().instant(&Utc));
    }

    #[test]
    fn all_day_and_durations() {
        assert_eq!(one("DTSTART;VALUE=DATE:20261207").length, Duration::days(1));
        assert_eq!(one("DTSTART:20261207T100000Z\r\nDURATION:PT1H30M").length, Duration::minutes(90));
    }

    #[test]
    fn other_text_is_not_a_calendar() {
        assert!(parse("<html>Sign in</html>", &Utc).is_none());
    }
}
