//! What is behind a widget, boiled down for choosing a readable colour: how much of it each of
//! the two inks (near-white and near-black) would get lost in. Shares, not an average: a few
//! bright highlights on a black scene raise the average enough to ask for black ink, which would
//! then vanish into the rest. Pure, so it is tested without a desktop.

use serde::Serialize;

/// Matches WidgetBackdrop in src/features/widgets/clock/ink.ts.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Backdrop {
    /// Share of the pixels behind the widget, 0 to 1, too bright for light ink to read on.
    pub washes_light: f32,
    /// Share of the same pixels too dark for dark ink to read on.
    pub swallows_dark: f32,
}

/// Relative luminance above which near-white ink falls under 3:1 contrast.
const TOO_BRIGHT_FOR_LIGHT: f32 = 0.30;
/// Relative luminance below which near-black ink gets hard to read (about 4:1).
const TOO_DARK_FOR_DARK: f32 = 0.18;

fn linear_table() -> [f32; 256] {
    let mut table = [0.0; 256];
    for (value, slot) in table.iter_mut().enumerate() {
        let c = value as f32 / 255.0;
        *slot = if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) };
    }
    table
}

/// `widget` is the pixels behind the widget, as rows of BGRA.
pub(super) fn analyze(widget: &[u8]) -> Option<Backdrop> {
    let count = widget.len() / 4;
    if count == 0 {
        return None;
    }
    let table = linear_table();
    let (mut bright, mut dark) = (0usize, 0usize);
    for pixel in widget.as_chunks::<4>().0 {
        let (b, g, r) = (pixel[0], pixel[1], pixel[2]);
        let luminance = 0.2126 * table[r as usize] + 0.7152 * table[g as usize] + 0.0722 * table[b as usize];
        bright += usize::from(luminance > TOO_BRIGHT_FOR_LIGHT);
        dark += usize::from(luminance < TOO_DARK_FOR_DARK);
    }
    let share = |part: usize| part as f32 / count as f32;
    Some(Backdrop { washes_light: share(bright), swallows_dark: share(dark) })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fill(r: u8, g: u8, b: u8, pixels: usize) -> Vec<u8> {
        (0..pixels).flat_map(|_| [b, g, r, 255]).collect()
    }

    #[test]
    fn a_pale_backdrop_loses_light_ink_and_a_dark_one_loses_dark_ink() {
        let light = analyze(&fill(240, 240, 240, 100)).unwrap();
        assert_eq!(light, Backdrop { washes_light: 1.0, swallows_dark: 0.0 });
        let dark = analyze(&fill(10, 10, 12, 100)).unwrap();
        assert_eq!(dark, Backdrop { washes_light: 0.0, swallows_dark: 1.0 });
        assert!(analyze(&[]).is_none());
    }

    #[test]
    fn bright_highlights_do_not_hide_how_much_is_black() {
        let mut pixels = fill(0, 0, 0, 80);
        pixels.extend(fill(255, 255, 255, 20));
        assert_eq!(analyze(&pixels).unwrap(), Backdrop { washes_light: 0.2, swallows_dark: 0.8 });
    }
}
