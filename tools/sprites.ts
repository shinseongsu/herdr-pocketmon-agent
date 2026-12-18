// Draws every Codemon sprite as an SVG from the character grids below.
//   node tools/sprites.ts            writes assets/sprites/*.svg (only files that changed)
//   node tools/sprites.ts --sheet F  also writes one contact sheet SVG to F
//
// A grid is 16 rows. A row of 8 characters is the left half and is mirrored; a row of 16 is used as
// it is. "." is empty, every other character is a key of the sprite's palette. "E" over "e" is an
// eye: open in the normal sprite, shut (a flat line) in the "-sleep" one. Critters and creatures are
// drawn in four tones each: "o" ink, "a" the hue, "b" its shade, and "l" for every other key.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { FOES, FX, MONSTERS, type Sprite } from "./sprite-data.ts";

interface Cell {
  ch: string;
  right: boolean;
}
type Paint = (cell: Cell) => string | null;
interface SheetItem {
  name: string;
  grid: Cell[][];
  paint: Paint;
  w: number;
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "sprites");

function expand(def: Sprite) {
  return def.rows.map((row) => {
    if (row.length === 16) return [...row].map((ch) => ({ ch, right: false }));
    if (row.length !== 8) throw new Error(`bad row "${row}"`);
    const left = [...row].map((ch) => ({ ch, right: false }));
    const right = [...row].reverse().map((ch) => ({ ch, right: true }));
    return [...left, ...right];
  });
}

function color(def: Sprite, cell: Cell, sleep: boolean) {
  let { ch } = cell;
  if (ch === ".") return null;
  if (sleep) {
    if (ch === "E") ch = "a";
    else if (ch === "w") ch = "a";
    else if (ch === "e") ch = "o";
  } else if (ch === "E" || ch === "e") ch = "o";
  if (cell.right && def.swap?.[ch]) {
    const s = def.swap[ch];
    return s.startsWith("#") ? s : def.pal[s];
  }
  // Four tones a sprite, as on an old handheld: ink, a hue, its shade and one light.
  if (ch === "m") ch = "o";
  else if (def.pal.l && "cdkws".includes(ch)) ch = "l";
  const c = def.pal[ch];
  if (!c) throw new Error(`no color for "${ch}"`);
  return c;
}

function rects(grid: Cell[][], paint: Paint, dx = 0, dy = 0) {
  let out = "";
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = paint(row[x]);
      if (!c) {
        x++;
        continue;
      }
      let e = x;
      while (e < row.length && paint(row[e]) === c) e++;
      out += `<rect x="${x + dx}" y="${y + dy}" width="${e - x}" height="1" fill="${c}"/>`;
      x = e;
    }
  });
  return out;
}

// Herdr draws an SVG crisp only at 8x its viewBox, and nothing may follow </svg> but one newline.
const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 8}" height="${h * 8}" shape-rendering="crispEdges">${body}</svg>\n`;

const files: Record<string, string> = {};
const sheet: SheetItem[] = [];
for (const [group, set] of [
  ["mon", MONSTERS],
  ["foe", FOES],
] as const) {
  for (const [key, def] of Object.entries(set)) {
    const grid = expand(def);
    if (grid.length !== 16) throw new Error(`${key}: ${grid.length} rows`);
    for (const sleep of group === "mon" ? [false, true] : [false]) {
      const name = `${group}-${key}${sleep ? "-sleep" : ""}`;
      files[`${name}.svg`] = svg(
        16,
        16,
        rects(grid, (cell) => color(def, cell, sleep)),
      );
      sheet.push({ name, grid, paint: (cell) => color(def, cell, sleep), w: 16 });
    }
  }
}
for (const [key, def] of Object.entries(FX)) {
  const grid = def.rows.map((row) => [...row].map((ch) => ({ ch, right: false })));
  const paint: Paint = (cell) => (cell.ch === "." ? null : def.pal[cell.ch]);
  files[`fx-${key}.svg`] = svg(def.w, grid.length, rects(grid, paint));
  sheet.push({ name: `fx-${key}`, grid, paint, w: def.w });
}

mkdirSync(OUT, { recursive: true });
let wrote = 0;
for (const [name, text] of Object.entries(files)) {
  const path = join(OUT, name);
  if (existsSync(path) && readFileSync(path, "utf8") === text) continue;
  writeFileSync(path, text);
  wrote++;
}
console.log(`${Object.keys(files).length} sprites, ${wrote} written`);

const at = process.argv.indexOf("--sheet");
if (at > 0) {
  const cols = 6,
    cell = 20;
  const rowsN = Math.ceil(sheet.length / cols);
  let body = `<rect width="${cols * cell}" height="${rowsN * cell}" fill="#8fc98a"/>`;
  sheet.forEach((s, i) => {
    body += rects(s.grid, s.paint, (i % cols) * cell + 2, Math.floor(i / cols) * cell + 2);
  });
  writeFileSync(process.argv[at + 1], svg(cols * cell, rowsN * cell, body));
}
