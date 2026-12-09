//! The desktop widgets' saved switches and positions. Every widget starts switched off.

use serde::{Deserialize, Serialize};

/// Where a widget's window sits, in physical screen pixels.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct Position {
    pub x: i32,
    pub y: i32,
}

/// The widgets there are.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Kind {
    Clock,
    Focus,
}

impl Kind {
    pub(crate) const ALL: [Kind; 2] = [Kind::Clock, Kind::Focus];

    /// The name the front end uses; WidgetId in src/features/widgets/api.ts.
    pub(crate) fn id(self) -> &'static str {
        match self {
            Kind::Clock => "clock",
            Kind::Focus => "focus",
        }
    }

    /// The window's label, matched by the `widget-*` entry in capabilities/default.json.
    pub(crate) fn label(self) -> &'static str {
        match self {
            Kind::Clock => "widget-clock",
            Kind::Focus => "widget-focus",
        }
    }

    pub(crate) fn from_id(id: &str) -> Option<Kind> {
        Kind::ALL.into_iter().find(|kind| kind.id() == id)
    }

    pub(crate) fn from_label(label: &str) -> Option<Kind> {
        Kind::ALL.into_iter().find(|kind| kind.label() == label)
    }

    /// Where the widget first appears: whether against the right edge of the screen (else the
    /// left), and how far below its top, in logical pixels.
    pub(crate) fn first_place(self) -> (bool, f64) {
        match self {
            Kind::Clock => (true, 100.0),
            Kind::Focus => (true, 360.0),
        }
    }
}

/// The file `widgets.json`. Left out of configuration transfer, as positions belong to one computer.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub(crate) struct Settings {
    pub clock: bool,
    pub clock_position: Option<Position>,
    pub focus: bool,
    pub focus_position: Option<Position>,
    /// Whether the widgets are held where they are, so that they cannot be dragged.
    pub locked: bool,
}

/// What the settings page sees. Mirrored by WidgetsState in src/features/widgets/api.ts.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetsState {
    pub clock: bool,
    pub focus: bool,
    pub locked: bool,
}

impl Settings {
    pub(crate) fn state(&self) -> WidgetsState {
        WidgetsState { clock: self.clock, focus: self.focus, locked: self.locked }
    }

    pub(crate) fn enabled(&self, kind: Kind) -> bool {
        match kind {
            Kind::Clock => self.clock,
            Kind::Focus => self.focus,
        }
    }

    pub(crate) fn set_enabled(&mut self, kind: Kind, enabled: bool) {
        match kind {
            Kind::Clock => self.clock = enabled,
            Kind::Focus => self.focus = enabled,
        }
    }

    pub(crate) fn position(&self, kind: Kind) -> Option<Position> {
        match kind {
            Kind::Clock => self.clock_position,
            Kind::Focus => self.focus_position,
        }
    }

    pub(crate) fn set_position(&mut self, kind: Kind, position: Position) {
        match kind {
            Kind::Clock => self.clock_position = Some(position),
            Kind::Focus => self.focus_position = Some(position),
        }
    }
}

/// Waits longer between tries to bring back a widget that keeps failing, so a webview that cannot
/// be built (out of memory, a broken WebView2 Runtime) or whose renderer dies at once is not asked
/// for again every few seconds forever, which would start and drop a renderer each time. Counted
/// in checks of the watch (`widgets::WATCH_INTERVAL` apart).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct Backoff {
    failures: u32,
    ticks_to_skip: u32,
    healthy_ticks: u32,
}

impl Backoff {
    pub(crate) const NEW: Self = Self { failures: 0, ticks_to_skip: 0, healthy_ticks: 0 };
    /// The most checks skipped between two tries.
    const MOST_SKIPPED: u32 = 20;
    /// Checks the widget must have stayed open for before its failures are forgotten.
    const HEALTHY_TICKS_TO_FORGIVE: u32 = 10;

    /// Call at each check where the widget is missing, before trying: true when this check is to
    /// be skipped.
    pub(crate) fn skip(&mut self) -> bool {
        if self.ticks_to_skip == 0 {
            return false;
        }
        self.ticks_to_skip -= 1;
        true
    }

    /// The widget could not be opened, or stopped working soon after it was. The first failure
    /// is tried again at the next check, the next after one skipped check, then three, seven and
    /// so on, up to [`Self::MOST_SKIPPED`].
    pub(crate) fn failed(&mut self) {
        self.failures = self.failures.saturating_add(1);
        self.healthy_ticks = 0;
        let doubled = 1_u32 << self.failures.saturating_sub(1).min(5);
        self.ticks_to_skip = (doubled - 1).min(Self::MOST_SKIPPED);
    }

    /// Call at each check where the widget is open and working.
    pub(crate) fn healthy_tick(&mut self) {
        if self.failures == 0 {
            return;
        }
        self.healthy_ticks += 1;
        if self.healthy_ticks >= Self::HEALTHY_TICKS_TO_FORGIVE {
            *self = Self::NEW;
        }
    }

    /// Forgets every failure, as when the person switches the widget on again.
    pub(crate) fn reset(&mut self) {
        *self = Self::NEW;
    }
}

/// Whether a top-left corner leaves enough of a window of `size` on one of the `screens`
/// (left, top, right, bottom) for the person to find and grab it.
pub(crate) fn reachable(position: Position, size: (i32, i32), screens: &[(i32, i32, i32, i32)]) -> bool {
    let (width, height) = (size.0.max(1), size.1.max(1));
    screens.iter().any(|&(left, top, right, bottom)| {
        let across = (position.x + width).min(right) - position.x.max(left);
        let down = (position.y + height).min(bottom) - position.y.max(top);
        across >= width / 3 && down >= height / 3
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn widgets_are_off_until_switched_on() {
        let saved: Settings = serde_json::from_str("{}").unwrap();
        assert_eq!(saved, Settings::default());
        assert!(!saved.clock && saved.clock_position.is_none());
        assert!(!saved.state().clock);
        assert!(!saved.state().locked);
    }

    #[test]
    fn each_widget_keeps_its_own_switch_and_place() {
        let mut settings = Settings::default();
        for kind in Kind::ALL {
            assert_eq!(Kind::from_id(kind.id()), Some(kind));
            assert_eq!(Kind::from_label(kind.label()), Some(kind));
            settings.set_enabled(kind, true);
            settings.set_position(kind, Position { x: 1, y: 2 });
            assert!(settings.enabled(kind));
            assert_eq!(settings.position(kind), Some(Position { x: 1, y: 2 }));
            settings.set_enabled(kind, false);
        }
        assert_eq!(Kind::from_id("unknown"), None);
    }

    #[test]
    fn a_saved_position_must_leave_the_widget_on_a_screen() {
        let screens = [(0, 0, 1920, 1080), (-1920, 0, 0, 1080)];
        let size = (560, 230);
        assert!(reachable(Position { x: 1200, y: 100 }, size, &screens));
        assert!(reachable(Position { x: -1500, y: 300 }, size, &screens));
        assert!(!reachable(Position { x: 1800, y: 100 }, size, &screens));
        assert!(!reachable(Position { x: 5000, y: 100 }, size, &screens));
        assert!(!reachable(Position { x: 100, y: 1070 }, size, &screens));
        assert!(!reachable(Position { x: 100, y: 100 }, size, &[]));
    }

    #[test]
    fn a_widget_that_keeps_failing_is_tried_less_and_less_often() {
        let mut backoff = Backoff::NEW;
        assert!(!backoff.skip());
        let mut skipped = Vec::new();
        for _ in 0..8 {
            backoff.failed();
            let mut count = 0;
            while backoff.skip() {
                count += 1;
            }
            skipped.push(count);
        }
        assert_eq!(skipped, [0, 1, 3, 7, 15, 20, 20, 20]);
    }

    #[test]
    fn failures_are_forgiven_only_after_a_long_healthy_stretch() {
        let mut backoff = Backoff::NEW;
        backoff.failed();
        backoff.failed();
        for _ in 0..Backoff::HEALTHY_TICKS_TO_FORGIVE - 1 {
            backoff.healthy_tick();
        }
        assert_ne!(backoff, Backoff::NEW);
        // A failure in the middle of the stretch starts it again.
        backoff.failed();
        backoff.healthy_tick();
        assert_ne!(backoff, Backoff::NEW);
        for _ in 0..Backoff::HEALTHY_TICKS_TO_FORGIVE {
            backoff.healthy_tick();
        }
        assert_eq!(backoff, Backoff::NEW);
    }

    #[test]
    fn switching_a_widget_on_again_forgets_its_failures() {
        let mut backoff = Backoff::NEW;
        backoff.failed();
        backoff.failed();
        backoff.reset();
        assert_eq!(backoff, Backoff::NEW);
    }
}
