// Gives a pet's flat fur its markings at draw time, so every pose gets the same look without being
// redrawn: a light muzzle, chest, paws and belly edge, shading underneath, and for the cat stripes
// along its back. Pure; adds `l` (light fur) and `s` (shaded fur) to the letters of sprite.ts.

export type Coat = "cat" | "dog";

export function coatRows(rows: readonly string[], coat: Coat): string[] {
  const at = (x: number, y: number) => rows[y]?.[x] ?? ".";
  const eyeRow = rows.findIndex((row) => row.includes("e"));
  const eyeColumn = eyeRow < 0 ? -1 : rows[eyeRow].indexOf("e");
  return rows.map((row, y) => [...row].map((pixel, x) => {
    if (pixel !== "k") return pixel;
    const onGround = y === rows.length - 1;
    // Paws: the lowest pixels of the legs.
    if (onGround && at(x, y - 1) === "k" && (at(x - 1, y) === "." || at(x + 1, y) === ".")) return "l";
    if (eyeRow >= 0) {
      // Muzzle, just under and ahead of the eye, then the chest below it.
      if (y === eyeRow + 1 && x > eyeColumn) return "l";
      if (y >= eyeRow + 2 && y <= eyeRow + 4 && x >= eyeColumn && (at(x + 1, y) === "." || at(x + 2, y) === ".")) return "l";
    }
    // Stripes over the cat's back, behind its head.
    const behindHead = eyeColumn < 0 || x < eyeColumn - 2;
    if (coat === "cat" && behindHead && x % 3 === 0 && (at(x, y - 1) === "." || at(x, y - 2) === ".")) return "s";
    // The underside is in shadow.
    if (!onGround && at(x, y + 1) === ".") return "s";
    return pixel;
  }).join(""));
}
