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

/// The settings that hold a calendar address, in the order they are read.
const ADDRESS_KEYS: [&str; 3] = ["url", "url_2", "url_3"];

/// The address to download. `webcal://` is the same thing over https; plain http is refused.
fn feed_url(setting: &str) -> Option<String> {
    let text = setting.trim();
    let rest = text.strip_prefix("webcal://").or_else(|| text.strip_prefix("https://"))?;
    (!rest.is_empty()).then(|| format!("https://{rest}"))
}

/// Every address that is set and usable, in order, each once.
fn addresses(settings: &Value) -> Vec<String> {
    let mut found: Vec<String> = Vec::new();
    for key in ADDRESS_KEYS {
        if let Some(url) = feed_url(settings[key].as_str().unwrap_or_default()) {
            if !found.contains(&url) { found.push(url); }
        }
    }
    found
}

fn download(agent: &ureq::Agent, url: &str) -> Option<String> {
    let response = agent.get(url).set("User-Agent", "skerry-calendar-plugin").call().ok()?;
    let mut text = String::new();
    response.into_reader().take(MAX_FEED + 1).read_to_string(&mut text).ok()?;
    (text.len() as u64 <= MAX_FEED).then_some(text)
}

/// One calendar address with what was last read from it.
struct Source {
    url: String,
    /// The last calendar read successfully, kept while the address cannot be reached.
    events: Vec<ics::Event>,
    /// Each calendar has its own schedule, so one that cannot be reached does not slow the others.
    next_download: Option<Instant>,
}

struct State {
    agent: ureq::Agent,
    sources: Vec<Source>,
}

impl State {
    fn new() -> Self {
        let agent = ureq::AgentBuilder::new()
            .https_only(true)
            .redirects(3)
            .timeout_connect(Duration::from_secs(5))
            .timeout(Duration::from_secs(20))
            .build();
        Self { agent, sources: Vec::new() }
    }

    fn refresh(&mut self, settings: &Value, forced: bool) -> Value {
        let urls = addresses(settings);
        // Keep what was read from an address that is still set; one taken out takes its events with it.
        self.sources.retain(|source| urls.contains(&source.url));
        for url in &urls {
            if !self.sources.iter().any(|source| &source.url == url) {
                self.sources.push(Source { url: url.clone(), events: Vec::new(), next_download: None });
            }
        }
        self.sources.sort_by_key(|source| urls.iter().position(|url| url == &source.url));
        if self.sources.is_empty() { return empty(); }
        let every = settings["refresh"].as_str().and_then(|s| s.parse().ok()).unwrap_or(300u64).clamp(300, 3_600);
        for (number, source) in self.sources.iter_mut().enumerate() {
            if !(forced || source.next_download.is_none_or(|at| Instant::now() >= at)) { continue; }
            let wait = match download(&self.agent, &source.url).and_then(|text| ics::parse(&text, &Local)) {
                Some(events) => { source.events = events; Duration::from_secs(every) }
                None => { eprintln!("Calendar {} could not be read; check the address and the connection", number + 1); RETRY }
            };
            source.next_download = Some(Instant::now() + wait);
        }
        let lead = settings["lead"].as_str().and_then(|s| s.parse().ok()).unwrap_or(10i64).clamp(0, 1_440);
        let options = feed::Options { lead_ms: lead * 60_000, all_day: settings["notify_all_day"].as_bool().unwrap_or(true),
                                      hold: settings["hold_start"].as_bool().unwrap_or(true) };
        let now = now();
        let events: Vec<ics::Event> = self.sources.iter().flat_map(|source| source.events.iter().cloned()).collect();
        let items = expand::occurrences(&events, now - feed::HOLD_MS, now + AHEAD_MS, &Local);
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
    fn up_to_three_addresses_are_read_once_each_in_order() {
        let same = json!({"url": "webcal://a.example/x.ics", "url_2": " ", "url_3": "https://a.example/x.ics"});
        assert_eq!(addresses(&same), ["https://a.example/x.ics"]);
        let mixed = json!({"url": "https://a.example/1.ics", "url_2": "http://bad.example/2.ics", "url_3": "webcal://b.example/3.ics"});
        assert_eq!(addresses(&mixed), ["https://a.example/1.ics", "https://b.example/3.ics"]);
        let later = json!({"url_2": "https://b.example/2.ics"});
        assert_eq!(addresses(&later), ["https://b.example/2.ics"]);
        assert!(addresses(&json!({})).is_empty());
    }

    #[test]
    fn only_secure_addresses_are_used() {
        assert_eq!(feed_url(" webcal://example.com/a.ics ").as_deref(), Some("https://example.com/a.ics"));
        assert_eq!(feed_url("https://example.com/a.ics").as_deref(), Some("https://example.com/a.ics"));
        for bad in ["", "http://example.com/a.ics", "https://", "file:///c:/a.ics"] {
            assert_eq!(feed_url(bad), None, "{bad}");
        }
    }
}
