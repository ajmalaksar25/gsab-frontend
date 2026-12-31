// Letters drawn in spreadsheet cells, 5 wide and 7 high. Used by the home headline, the 404 page
// and the share image.
const GLYPHS = {
  A: "01110 10001 10001 11111 10001 10001 10001",
  B: "11110 10001 10001 11110 10001 10001 11110",
  C: "01111 10000 10000 10000 10000 10000 01111",
  D: "11110 10001 10001 10001 10001 10001 11110",
  E: "11111 10000 10000 11110 10000 10000 11111",
  F: "11111 10000 10000 11110 10000 10000 10000",
  G: "01111 10000 10000 10011 10001 10001 01111",
  H: "10001 10001 10001 11111 10001 10001 10001",
  I: "111 010 010 010 010 010 111",
  L: "10000 10000 10000 10000 10000 10000 11111",
  M: "10001 11011 10101 10101 10001 10001 10001",
  N: "10001 11001 10101 10101 10011 10001 10001",
  O: "01110 10001 10001 10001 10001 10001 01110",
  R: "11110 10001 10001 11110 10100 10010 10001",
  S: "01111 10000 10000 01110 00001 00001 11110",
  T: "11111 00100 00100 00100 00100 00100 00100",
  U: "10001 10001 10001 10001 10001 10001 01110",
  W: "10001 10001 10001 10101 10101 11011 10001",
  Y: "10001 10001 01010 00100 00100 00100 00100",
  "#": "01010 01010 11111 01010 11111 01010 01010",
  "!": "1 1 1 1 1 0 1",
  ".": "0 0 0 0 0 0 1",
};

/** lines: [{ text, x, y, by }] in cell units. Returns [{ x, y, by, letter }]. */
export function layoutCells(lines) {
  const cells = [];
  let letter = 0;
  for (const { text, x, y, by } of lines) {
    let left = x;
    for (const char of text) {
      if (char === " ") {
        left += 4;
        continue;
      }
      const rows = GLYPHS[char].split(" ");
      rows.forEach((row, dy) => {
        [...row].forEach((on, dx) => {
          if (on === "1") cells.push({ x: left + dx, y: y + dy, by, letter });
        });
      });
      left += rows[0].length + 1;
      letter += 1;
    }
  }
  return cells;
}

export function cellsPath(cells) {
  return cells.map(({ x, y }) => `M${x} ${y}h.93v.93h-.93z`).join("");
}

/** 0 -> A, 25 -> Z, 26 -> AA */
export function columnLetter(index) {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}
