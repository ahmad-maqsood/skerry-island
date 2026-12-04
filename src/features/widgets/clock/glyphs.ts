/**
 * The big weekday's letters, as filled outlines on a 56-unit-high grid with 9.5-unit strokes. Our
 * own lettering in the style of the Mond desktop skin, drawn to its proportions: wide letters whose
 * ends are cut (at 45 degrees, along a diagonal, or straight across), joints left open, and pieces
 * that float apart: the F's top bar, the left stem of the H and N, the A's foot, an R without a
 * stem, an S and a U with a flat-cut end, a D and an I with slanted ends, a T that is a bar over a
 * stem. Only the letters of the seven weekdays exist. A letter made of several pieces (F, E, M, N,
 * A, O) is one path; the pieces never overlap, and holes (the D, the O) need the even-odd fill
 * rule (ClockWidget.css).
 */
export const GLYPH_HEIGHT = 56;
const LETTER_GAP = 30;
const SPACE = 36;

type Glyph = { width: number; path: string };

const GLYPHS: Record<string, Glyph> = {
  A: { width: 56, path: "M0 56L28 0L46.2 36.5H35.8L28 20.7L10.4 56Z M40.9 46.5H51.2L56 56H45.6Z" },
  D: { width: 46, path: "M0 0H18A28 28 0 0 1 18 56H0L9.5 46.5H18A18.5 18.5 0 0 0 18 9.5H9.5Z" },
  E: { width: 38, path: "M0 0H38V9.5H9.5Z M0 56V23.3H36V32.8H9.5V46.5H38V56Z" },
  F: { width: 36.7, path: "M0 0H36.7V9.5H9.5Z M0 56V28H36.7V37.5H9.5V56Z" },
  H: { width: 46.5, path: "M0 56V33L9.5 23.5H37V0H46.5V56H37V33H9.5V56Z" },
  I: { width: 9.5, path: "M0 0L9.5 9.5V46.5L0 56Z" },
  M: { width: 62, path: "M0.2 0L31 54.7L61.8 0H49.8L31 33.3L12.2 0Z M0 56V30L9.5 20.5V56Z M62 56V30L52.5 20.5V56Z" },
  N: { width: 46, path: "M0 0H12L36.5 40.4V0H46V56H34Z M0 16L9.5 31.6V56H0Z" },
  O: { width: 56, path: "M6.7 46.2A28 28 0 0 1 46.2 6.7L39.4 13.5A18.5 18.5 0 0 0 13.5 39.4Z M49.3 9.8A28 28 0 0 1 9.8 49.3L16.6 42.5A18.5 18.5 0 0 0 42.5 16.6Z" },
  R: { width: 43.3, path: "M0 0H24A19 19 0 0 1 32.2 36.2L43.3 56H32.4L16.2 28.5H24A9.5 9.5 0 0 0 24 9.5H5.8Z" },
  S: { width: 46.25, path: "M16 0A16.25 16.25 0 0 0 16 32.5H30A6.75 6.75 0 0 1 30 46.5V56A16.25 16.25 0 0 0 30 23.5H16A6.75 6.75 0 0 1 16 9.5Z" },
  T: { width: 28.4, path: "M0 0H28.4V9.5H9.5V56H0Z" },
  U: { width: 47, path: "M0 0H9.5V32.5A14 14 0 0 0 37.5 32.5H47A23.5 23.5 0 0 1 0 32.5Z" },
  W: { width: 73, path: "M0.1 0L15.6 56H26.4L36.5 19.7L46.5 56H57.5L73 0H62L52 36.3L42 0H31.1L21 36.3L10.9 0Z" },
  Y: { width: 55, path: "M55 0H43.5L27.8 21.3L11.7 0H0L21.3 28L0 56H12.7Z" },
};

export type PlacedGlyph = { x: number; path: string };

/** The word's letters with their left edges, and the word's total width in grid units. */
export function layoutWord(word: string): { width: number; glyphs: PlacedGlyph[] } {
  const glyphs: PlacedGlyph[] = [];
  let x = 0;
  for (const letter of word.toUpperCase()) {
    if (letter === " ") {
      x += SPACE;
      continue;
    }
    const glyph = GLYPHS[letter];
    if (!glyph) continue;
    glyphs.push({ x, path: glyph.path });
    x += glyph.width + LETTER_GAP;
  }
  return { width: Math.max(0, x - LETTER_GAP), glyphs };
}

export function hasGlyph(letter: string) {
  return letter.toUpperCase() in GLYPHS;
}
