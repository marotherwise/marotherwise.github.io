// The handle's leading @ doubles as the standalone stamp on the desk.
export const atMark = [
  ".....#######.....",
  "...###########...",
  "..####.....####..",
  ".###.........###.",
  ".##....###.##.##.",
  "###..########.###",
  "##..####..###..##",
  "##..###...###..##",
  "##..###...###..##",
  "##..###...###.###",
  "###..###########.",
  ".##...####.####..",
  ".###.............",
  "..####......##...",
  "...###########...",
  ".....#######.....",
];

export const smallMark = [
  "...#####...",
  "..##...##..",
  ".##.###.##.",
  "##.##.#..##",
  "##.#..#..##",
  "##.#######.",
  ".##........",
  "..#######..",
  "...#####...",
];

export function pixels(rows, draw) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "#") draw(x, y);
  });
}

export function stampMark(ctx, x, y, unit) {
  ctx.fillStyle = "#dc281b";
  pixels(atMark, (i, j) => ctx.fillRect(x + i * unit, y + j * unit, unit, unit));
}
