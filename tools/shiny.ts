import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
// Build a fixed alternate palette per species, shared across all three poses.
import { DEX } from "../assets/dex.js";
import { shinyPalette } from "./palette.ts";

const root = fileURLToPath(new URL("../assets/", import.meta.url));
mkdirSync(`${root}custom/shiny`, { recursive: true });
for (const [n, mon] of Object.entries(DEX)) {
  for (const pose of ["front", "sleep", "image"] as const) {
    const src = root + mon[pose];
    const dest = `${root}custom/shiny/${n}-${pose}.png`;
    // Gold highlights keep even monochrome sprites distinct.
    execFileSync("magick", [src, ...shinyPalette(n), "-strip", `PNG32:${dest}`]);
  }
}
