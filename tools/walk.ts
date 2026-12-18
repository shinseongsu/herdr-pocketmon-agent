// Render only the short victory walk in Herdr. The rest of the time the sprite is static.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DEX } from "../assets/dex.js";
import type { Atlas } from "./import-pokemon.ts";
import { shinyPalette } from "./palette.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const src = resolve(process.argv[2] || `${root}../poketmon-blue/public/game/native/monster`);
const dest = `${root}assets/custom/walk`;
mkdirSync(dest, { recursive: true });
for (const [n, species] of Object.entries(DEX)) {
  const id = species.front.split("/").at(-1)?.split(".")[0];
  const { width, height, columns, animations }: Atlas = JSON.parse(readFileSync(`${src}/${id}.json`, "utf8"));
  const args = [`${src}/${id}.png`, "-background", "none", "-gravity", "NorthWest"];
  for (const { pose } of animations[0][2]) {
    args.push(
      "(",
      "-clone",
      "0",
      "-crop",
      `${width}x${height}+${(pose % columns) * width}+${Math.floor(pose / columns) * height}`,
      "+repage",
      "-trim",
      "+repage",
      "-sample",
      "30x30",
      "-gravity",
      "South",
      "-extent",
      "32x32",
      "-gravity",
      "NorthWest",
      ")",
    );
  }
  const path = `${dest}/${n}`;
  args.push(
    "-delete",
    "0",
    "-set",
    "delay",
    "14",
    "-set",
    "dispose",
    "Background",
    "-loop",
    "0",
    "-write",
    `${path}-out.gif`,
    "-flop",
    "-write",
    `${path}-back.gif`,
    ...shinyPalette(n),
    "-write",
    `${path}-shiny-back.gif`,
    "-flop",
    `${path}-shiny-out.gif`,
  );
  execFileSync("magick", args);
}
