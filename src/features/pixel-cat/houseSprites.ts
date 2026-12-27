// The width of a pet's bed (FloorHome.tsx) and the dust cloud of a fight. Same letters as
// sprite.ts: `k` fur, `d` darker fur, `p` pink.

export const HOUSE_COLUMNS = 16;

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
