import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
// One sheet per species. Columns: prepare / strike / recover / flinch.
// Rows: ally / wild / shiny ally / shiny wild.
import { DEX } from "../assets/dex.js";
import type { Atlas } from "./import-pokemon.ts";
import { shinyPalette } from "./palette.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const src = resolve(process.argv[2] || `${root}../poketmon-blue/public/game/native/monster`);
const dest = `${root}assets/custom/battle`;
mkdirSync(dest, { recursive: true });
for (const [n, entry] of Object.entries(DEX)) {
  const id = entry.front.split("/").at(-1)?.split(".")[0];
  if (!id) throw Error(`Missing sprite ID for ${n}`);
  const {
    width: w,
    height: h,
    columns,
    animations,
  }: Atlas = JSON.parse(readFileSync(`${src}/${id}.json`, "utf8"));
  const args = [`${src}/${id}.png`, "-background", "none", "-gravity", "NorthWest"];
  for (const dir of [1, 7]) {
    const sequence = (i: number) => [...new Set(animations[i][dir].map((f) => f.pose))];
    const attack = sequence(1);
    const frames = [attack[0], attack[attack.length - 1], attack[1] ?? sequence(2)[0], sequence(6)[0]];
    for (const pose of frames) {
      const x = (pose % columns) * w,
        y = Math.floor(pose / columns) * h;
      args.push(
        "(",
        "-clone",
        "0",
        "-crop",
        `${w}x${h}+${x}+${y}`,
        "+repage",
        "-trim",
        "+repage",
        "-sample",
        "46x46",
        "-gravity",
        "South",
        "-extent",
        "48x48",
        "-gravity",
        "NorthWest",
        ")",
      );
    }
  }
  args.push(
    "-delete",
    "0",
    "+append",
    "-crop",
    "192x48",
    "+repage",
    "-append",
    "(",
    "+clone",
    ...shinyPalette(n),
    ")",
    "-append",
    "-strip",
    `PNG32:${dest}/${n}.png`,
  );
  execFileSync("magick", args);
}
