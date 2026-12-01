// The two little houses at the ends of the open island's floor, a peeking pair of eyes for
// whoever is inside, and the dust cloud of a fight. Same letters as sprite.ts: `r` the roof, `w` a
// wall, `e` the dark of the doorway, `k` fur, `d` darker fur, `p` pink.

export const HOUSE_COLUMNS = 16;
export const HOUSE_ROWS = 10;

/** A kennel: a gable roof over a wide arched doorway. */
export const DOG_HOUSE = [
  ".......rr.......",
  "......rrrr......",
  ".....rrrrrr.....",
  "....rrrrrrrr....",
  "...rrrrrrrrrr...",
  "..rrrrrrrrrrrr..",
  "..wwwweeeewwww..",
  "..wwweeeeeewww..",
  "..wwweeeeeewww..",
  "..wwweeeeeewww..",
] as const;

/** A cat's cottage with two pointed ears on the roof. */
export const CAT_HOUSE = [
  "..rr........rr..",
  "..rrr......rrr..",
  "..rrrrrrrrrrrr..",
  "..rrrrrrrrrrrr..",
  "..wwwwwwwwwwww..",
  "..wwwweeeewwww..",
  "..wwweeeeeewww..",
  "..wwweeeeeewww..",
  "..wwweeeeeewww..",
  "..wwweeeeeewww..",
] as const;

/** Two eyes in the dark of the doorway, one pixel row high, placed over the door (FloorHome.css). */
export const PEEK_EYES = [".k..k."] as const;

/** The dust cloud of a fight: lumps of fur, a darker paw or two and a few stars (`p`). Two frames wobble. */
export const BRAWL_COLUMNS = 20;
export const BRAWL = [
  [
    "......kkk.....p.....",
    "..kk.kkkkkk.kkk..p..",
    ".kkkkkkkkkkkkkkkk...",
    "kkkkdkkkkkkdkkkkkk..",
    ".kkkkkkpkkkkkkkkkk..",
    "kkkkkkkkkkkdkkkkkk..",
    ".kkkkkkkkkkkkkkkk...",
    "..kkk.kkkkkk.kkk....",
    "...k..kk..kk........",
  ],
  [
    "....p...kkk.........",
    "..kkk.kkkkkkk.kk....",
    ".kkkkkkkkkkkkkkkkk.p",
    "kkkkkkkdkkkkkkdkkkk.",
    "kkkdkkkkkkpkkkkkkkk.",
    ".kkkkkkkkkkkkkkkkkk.",
    "..kkkkkkdkkkkkkkkk..",
    "...kkk.kkkkk.kkk....",
    "....k...kk...kk.....",
  ],
] as const;
