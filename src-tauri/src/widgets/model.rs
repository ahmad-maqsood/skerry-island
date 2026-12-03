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
    Note,
    Playing,
    Focus,
}

impl Kind {
    pub(crate) const ALL: [Kind; 4] = [Kind::Clock, Kind::Note, Kind::Playing, Kind::Focus];

    /// The name the front end uses; WidgetId in src/features/widgets/api.ts.
    pub(crate) fn id(self) -> &'static str {
        match self {
            Kind::Clock => "clock",
            Kind::Note => "note",
            Kind::Playing => "nowPlaying",
            Kind::Focus => "focus",
        }
    }

    /// The window's label, matched by the `widget-*` entry in capabilities/default.json.
    pub(crate) fn label(self) -> &'static str {
        match self {
            Kind::Clock => "widget-clock",
            Kind::Note => "widget-note",
            Kind::Playing => "widget-playing",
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
            Kind::Note => (false, 80.0),
            Kind::Playing => (false, 320.0),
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
    pub note: bool,
    pub note_position: Option<Position>,
    pub now_playing: bool,
    pub now_playing_position: Option<Position>,
    pub focus: bool,
    pub focus_position: Option<Position>,
}

/// What the settings page sees. Mirrored by WidgetsState in src/features/widgets/api.ts.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetsState {
    pub clock: bool,
    pub note: bool,
    pub now_playing: bool,
    pub focus: bool,
}

impl Settings {
    pub(crate) fn state(&self) -> WidgetsState {
        WidgetsState { clock: self.clock, note: self.note, now_playing: self.now_playing, focus: self.focus }
    }

    pub(crate) fn enabled(&self, kind: Kind) -> bool {
        match kind {
            Kind::Clock => self.clock,
            Kind::Note => self.note,
            Kind::Playing => self.now_playing,
            Kind::Focus => self.focus,
        }
    }

    pub(crate) fn set_enabled(&mut self, kind: Kind, enabled: bool) {
        match kind {
            Kind::Clock => self.clock = enabled,
            Kind::Note => self.note = enabled,
            Kind::Playing => self.now_playing = enabled,
            Kind::Focus => self.focus = enabled,
        }
    }

    pub(crate) fn position(&self, kind: Kind) -> Option<Position> {
        match kind {
            Kind::Clock => self.clock_position,
            Kind::Note => self.note_position,
            Kind::Playing => self.now_playing_position,
            Kind::Focus => self.focus_position,
        }
    }

    pub(crate) fn set_position(&mut self, kind: Kind, position: Position) {
        match kind {
            Kind::Clock => self.clock_position = Some(position),
            Kind::Note => self.note_position = Some(position),
            Kind::Playing => self.now_playing_position = Some(position),
            Kind::Focus => self.focus_position = Some(position),
        }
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
}
