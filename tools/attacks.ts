// Primary type number, rim, core and silhouette. The projectile flies down and left.
import { readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../assets/sprites/", import.meta.url);
const shapes: Record<number, [rim: string, core: string, path: string]> = {
  1: ["984522", "ffd56a", "M0 34L18 14L16 7L30 11L48 0L39 20L48 31L31 30L17 46L19 35Z"],
  3: ["0959bf", "53ebff", "M46 1Q43 22 31 37C9 59 -10 23 13 15Z"],
  4: ["125c28", "7ef221", "M3 43Q1 9 44 3Q40 49 3 43M6 40L30 16L11 39Z"],
  5: ["ea7a07", "fff233", "M32 2H48L31 18H41L1 46L17 26H8Z"],
  6: ["208aca", "d1ffff", "M3 44L9 19L39 2L45 12L29 38Z"],
  7: ["9c240e", "ff7327", "M3 29L13 14L19 18L24 10L29 13L36 6L45 15L38 29L21 44L7 40Z"],
  8: ["72188c", "e96afa", "M10 14Q16 3 29 12Q46 6 42 24Q48 38 30 38Q17 49 6 38Q0 23 10 14"],
  9: ["753219", "eeb04e", "M1 38L13 14L29 7L44 18L31 41Z"],
  10: ["5856ab", "c4faff", "M0 40Q32 29 44 0Q46 38 0 40M10 46Q34 39 47 20Q44 43 10 46"],
  11: ["b01566", "ff74cd", "M24 1L30 17L47 24L30 30L24 47L17 30L1 24L17 17Z"],
  12: ["536411", "c7fa33", "M3 45L14 16L45 2L34 34Z"],
  13: ["604437", "cea46f", "M2 24L13 7L31 4L45 19L37 39L19 44L4 37Z"],
  14: ["410569", "a051ff", "M2 26Q6 9 21 14L43 1L38 15L47 14L36 37Q14 55 2 26"],
  15: ["331678", "a49aff", "M2 40L12 18L28 12L25 2L46 8L36 28L24 26L13 45Z"],
  16: ["170f32", "9257bd", "M1 39Q33 26 27 3Q52 16 37 34Q22 50 1 39"],
  17: ["384252", "d5ecff", "M1 46L17 17L44 2L32 31Z"],
};
for (const [type, [rim, core, d]] of Object.entries(shapes)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-3 -3 54 54">
 <path fill="#${rim}" d="M9 28L46 0L33 25L48 16L26 40Z"/>
 <path fill="#${core}" stroke="#${rim}" stroke-width="3" stroke-linejoin="round" d="${d}"/>
 <path fill="#fff" d="M10 37L19 23L34 14L26 25Z"/>
 </svg>`;
  writeFileSync(new URL(`cast-${type}.svg`, dir), svg);
}
writeFileSync(
  new URL("cast-2.svg", dir),
  readFileSync(new URL("fire-jet.svg", dir), "utf8")
    .replace("<defs>", '<g transform="translate(96 96) rotate(180)"><defs>')
    .replace("</svg>", "</g></svg>"),
);
