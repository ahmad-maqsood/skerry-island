//! Whether to hide or show the island because of a full-screen app (usually a game) on its
//! monitor. It only brings back what it hid itself, and the user's own show / hide wins until
//! that app is left. Pure state, so it is testable without a window.

#[derive(Debug, PartialEq, Eq)]
pub(super) enum Action { Keep, Hide, Show }

#[derive(Debug, Default)]
pub(super) struct GameHide {
    covering: bool,
    /// A notification wants the island out for a moment ("Still show notifications").
    notice: bool,
    /// The user showed or hid the island during this full-screen spell.
    overridden: bool,
    /// The island is hidden because of us.
    hidden: bool,
}

impl GameHide {
    pub(super) const fn new() -> Self {
        Self { covering: false, notice: false, overridden: false, hidden: false }
    }

    pub(super) fn update(&mut self, covering: bool, notice: bool, visible: bool) -> Action {
        self.covering = covering;
        self.notice = notice;
        if !covering {
            self.overridden = false;
        } else if self.overridden {
            return Action::Keep;
        }
        if covering && !notice {
            if !visible {
                return Action::Keep;
            }
            self.hidden = true;
            return Action::Hide;
        }
        if std::mem::take(&mut self.hidden) { Action::Show } else { Action::Keep }
    }

    /// The user showed or hid the island (shortcut, tray, relaunch).
    pub(super) fn user_changed(&mut self) {
        self.hidden = false;
        self.overridden = self.covering;
    }

    /// Whether the first show at startup has to wait for the game to be left.
    pub(super) fn defer_first_show(&mut self) -> bool {
        let defer = self.covering && !self.notice && !self.overridden;
        self.hidden |= defer;
        defer
    }
}

#[cfg(test)]
mod tests {
    use super::{Action, GameHide};

    #[test]
    fn hides_for_a_game_and_returns_afterwards() {
        let mut game = GameHide::new();
        assert_eq!(game.update(true, false, true), Action::Hide);
        assert_eq!(game.update(false, false, false), Action::Show);
    }

    #[test]
    fn an_island_the_user_had_hidden_stays_hidden() {
        let mut game = GameHide::new();
        assert_eq!(game.update(true, false, false), Action::Keep);
        assert_eq!(game.update(true, true, false), Action::Keep);
        assert_eq!(game.update(false, false, false), Action::Keep);
    }

    #[test]
    fn a_notice_brings_it_out_for_a_moment() {
        let mut game = GameHide::new();
        assert_eq!(game.update(true, false, true), Action::Hide);
        assert_eq!(game.update(true, true, false), Action::Show);
        assert_eq!(game.update(true, false, true), Action::Hide);
    }

    #[test]
    fn the_users_choice_wins_until_the_game_is_left() {
        let mut game = GameHide::new();
        assert_eq!(game.update(true, false, true), Action::Hide);
        game.user_changed();
        assert_eq!(game.update(true, true, true), Action::Keep);
        assert_eq!(game.update(true, false, true), Action::Keep);
        assert_eq!(game.update(false, false, true), Action::Keep);
        assert_eq!(game.update(true, false, true), Action::Hide);
    }

    #[test]
    fn a_start_during_a_game_waits_for_it_to_end() {
        let mut game = GameHide::new();
        assert_eq!(game.update(true, false, false), Action::Keep);
        assert!(game.defer_first_show());
        assert_eq!(game.update(false, false, false), Action::Show);
    }
}
