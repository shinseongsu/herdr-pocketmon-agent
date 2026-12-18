// node tools/import-pokemon.ts [path to native/]   (requires ImageMagick 7)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = resolve(process.argv[2] || `${root}../poketmon-blue/public/game/native`);
const out = `${root}assets/`;
interface RosterEntry {
  id: number;
  dex: number;
  name: string;
  types: number[];
  preEvolution: number;
}
export interface Atlas {
  width: number;
  height: number;
  columns: number;
  animations: { pose: number }[][][];
}
const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8"));
const roster = read<{ monsters: RosterEntry[] }>(`${source}/data.json`).monsters;
mkdirSync(`${out}custom/pokemon`, { recursive: true });

function sprite(id: number, direction: 1 | 7, size: 32 | 48, sleep = false) {
  const file = `${source}/monster/${id}`;
  const { width, height, columns, animations } = read<Atlas>(`${file}.json`);
  const { pose } = animations[sleep ? 5 : 0][direction][0];
  const x = (pose % columns) * width;
  const y = Math.floor(pose / columns) * height;
  const path = `custom/pokemon/${size === 48 ? "wild-" : ""}${id}${sleep ? "-sleep" : ""}.png`;
  execFileSync("magick", [
    `${file}.png`,
    "-crop",
    `${width}x${height}+${x}+${y}`,
    "+repage",
    "-trim",
    "+repage",
    "-sample",
    `${size - 2}x${size - 2}`,
    "-background",
    "none",
    "-gravity",
    "south",
    "-extent",
    `${size}x${size}`,
    "-strip",
    `PNG32:${out}${path}`,
  ]);
  return path;
}

const dex: Record<
  number,
  {
    name: string;
    type: number;
    secondary: number;
    image: string;
    front: string;
    sleep: string;
    parent: number;
  }
> = {};
for (const { id, dex: number, name, types, preEvolution } of roster) {
  if (number < 1 || number > 386 || dex[number]) continue;
  dex[number] = {
    name,
    type: types[0],
    secondary: types[1] ?? 0,
    image: sprite(id, 7, 48),
    front: sprite(id, 1, 32),
    sleep: sprite(id, 1, 32, true),
    parent: roster[preEvolution]?.dex || 0,
  };
}
if (Object.keys(dex).length !== 386) throw Error("Incomplete Pokédex");
writeFileSync(`${out}dex.js`, `export const DEX = ${JSON.stringify(dex).replaceAll('},"', '},\n"')};\n`);
