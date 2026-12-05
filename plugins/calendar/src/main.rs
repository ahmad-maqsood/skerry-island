//! Calendar plugin: upcoming events as sessions and reminders as notifications, read from the
//! user's own iCal address. It never writes to the calendar.

mod expand;
mod feed;
mod ics;
mod link;

use chrono::Local;
use serde_json::{json, Value};
use skerry_plugin_sdk::{empty, now, run};
use std::{cell::Cell, io::Read, time::{Duration, Instant}};

/// How often reminders are re-checked. The calendar itself is downloaded far less often.
const TICK: Duration = Duration::from_secs(15);
const RETRY: Duration = Duration::from_secs(60);
const AHEAD_MS: i64 = 7 * 24 * 3_600_000;
const MAX_FEED: u64 = 10 * 1024 * 1024;

/// The address to download. `webcal://` is the same thing over https; plain http is refused.
fn feed_url(setting: &str) -> Option<String> {
    let text = setting.trim();
    let rest = text.strip_prefix("webcal://").or_else(|| text.strip_prefix("https://"))?;
    (!rest.is_empty()).then(|| format!("https://{rest}"))
}

fn download(agent: &ureq::Agent, url: &str) -> Option<String> {
    let response = agent.get(url).set("User-Agent", "skerry-calendar-plugin").call().ok()?;
    let mut text = String::new();
    response.into_reader().take(MAX_FEED + 1).read_to_string(&mut text).ok()?;
    (text.len() as u64 <= MAX_FEED).then_some(text)
}

struct State {
    agent: ureq::Agent,
    /// The last calendar read successfully, kept while the address cannot be reached.
    events: Vec<ics::Event>,
    next_download: Option<Instant>,
}

impl State {
    fn new() -> Self {
        let agent = ureq::AgentBuilder::new()
            .https_only(true)
            .redirects(3)
            .timeout_connect(Duration::from_secs(5))
            .timeout(Duration::from_secs(20))
            .build();
        Self { agent, events: Vec::new(), next_download: None }
    }

    fn refresh(&mut self, settings: &Value, forced: bool) -> Value {
        let Some(url) = feed_url(settings["url"].as_str().unwrap_or_default()) else { return empty() };
        if forced || self.next_download.is_none_or(|at| Instant::now() >= at) {
            let every = settings["refresh"].as_str().and_then(|s| s.parse().ok()).unwrap_or(300u64).clamp(300, 3_600);
            let wait = match download(&self.agent, &url).and_then(|text| ics::parse(&text, &Local)) {
                Some(events) => { self.events = events; Duration::from_secs(every) }
                None => { eprintln!("Calendar could not be read; check the address and the connection"); RETRY }
            };
            self.next_download = Some(Instant::now() + wait);
        }
        let lead = settings["lead"].as_str().and_then(|s| s.parse().ok()).unwrap_or(10i64).clamp(0, 1_440);
        let options = feed::Options { lead_ms: lead * 60_000, all_day: settings["notify_all_day"].as_bool().unwrap_or(true),
                                      hold: settings["hold_start"].as_bool().unwrap_or(true) };
        let now = now();
        let items = expand::occurrences(&self.events, now - feed::HOLD_MS, now + AHEAD_MS, &Local);
        feed::publish_data(&items, options, now, &Local)
    }
}

fn main() {
    let mut state = State::new();
    let forced = Cell::new(false);
    let result = run(
        TICK,
        |settings| Ok(state.refresh(settings, forced.take())),
        |action, _| match action {
            "refresh" => { forced.set(true); Ok(Value::Null) }
            other => link::resolve(other).map(|url| json!({ "openUrl": url })).ok_or_else(|| "Unknown action".into()),
        },
    );
    if result.is_err() { std::process::exit(1); }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_secure_addresses_are_used() {
        assert_eq!(feed_url(" webcal://example.com/a.ics ").as_deref(), Some("https://example.com/a.ics"));
        assert_eq!(feed_url("https://example.com/a.ics").as_deref(), Some("https://example.com/a.ics"));
        for bad in ["", "http://example.com/a.ics", "https://", "file:///c:/a.ics"] {
            assert_eq!(feed_url(bad), None, "{bad}");
        }
    }
}
