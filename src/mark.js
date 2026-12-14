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

// Omar's avatar, the smiling desk computer: the site icon and logo everywhere
// except the hero, which keeps the @. k ink, p paper, r red, s drop shadow.
export const avatar = [
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkk..",
  "kppppppppppppppppppppppppppk..",
  "kppppppppppppppppppppppppppkss",
  "kppkkkkkkkkkkkkkkkkkkkkkkppkss",
  "kppkkkkkkkkkkkkkkkkkkkkkkppkss",
  "kppkkkkkkkkkkkkkkkkkkkkkkppkss",
  "kppkkkkkppkkkkkkkkppkkkkkppkss",
  "kppkkkkkppkkkkkkkkppkkkkkppkss",
  "kppkkkkkppkkkkkkkkppkkkkkppkss",
  "kppkkkkkppkkkkkkkkppkkkkkppkss",
  "kppkkkkkkkkkkkkkkkkkkkkkkppkss",
  "kppkkkkkkkpkkkkkkpkkkkkkkppkss",
  "kppkkkkkkkkppppppkkkkkkkkppkss",
  "kppkkkkkkkkkkkkkkkkkkkkkkppkss",
  "kppkkkkkkkkkkkkkkkkkkkkkkppkss",
  "kppkkkkkkkkkkkkkkkkkkkkkkppkss",
  "kppppppppppppppppppppppppppkss",
  "kppppppppppppppppppprrrrpppkss",
  "kppppppppppppppppppprrrrpppkss",
  "kkkkkkkkkkkkkkkkkkkkkkkkkkkkss",
  "..kkkkkkkkkkkkkkkkkkkkkkkkksss",
  "..kpppppppppppppppppppppppksss",
  "..kpppppppppppppppppppppppks..",
  "..kkkkkkkkkkkkkkkkkkkkkkkkks..",
  "...sssssssssssssssssssssssss..",
];

// The same face for small spots such as the OS menu bar.
export const smallAvatar = [
  "kkkkkkkkkk.",
  "kppppppppks",
  "kpkkkkkkpks",
  "kpkpkkpkpks",
  "kpkkppkkpks",
  "kpkkkkkkpks",
  "kpppppprpks",
  "kkkkkkkkkks",
  ".kppppppks.",
  ".kkkkkkkks.",
];

export const avatarInk = { k: "#101210", p: "#e2e8de", r: "#d63422", s: "#3c413b" };

export function stampAvatar(ctx, x, y, unit, ink = avatarInk, rows = avatar) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = ink[row[i]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + i * unit, y + j * unit, unit, unit);
    }
  });
}
