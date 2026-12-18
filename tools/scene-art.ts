import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEX } from "../assets/dex.js";

const root = fileURLToPath(new URL("../assets/", import.meta.url));
const save = (name: string, body: string) =>
  writeFileSync(
    `${root}sprites/${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="-60 -60 120 120">${body}</svg>`,
  );
const ball = readFileSync(`${root}sprites/capture.svg`, "utf8");
for (const angle of [-28, 28, 90, 180, 270])
  writeFileSync(
    `${root}sprites/ball-${angle}.svg`,
    ball.replace("<path ", `<g transform="rotate(${angle} 12 12)"><path `).replace("</svg>", "</g></svg>"),
  );
save("lock", '<circle r="54" fill="#142b35"/><circle r="41" fill="#51ffa5"/><circle r="25" fill="#edfff5"/>');
save(
  "pulse",
  '<circle r="56" stroke="#fffdd0" stroke-width="2" fill="none"/><circle r="50" stroke="#7defff" stroke-width="1" fill="none"/>',
);
save(
  "sparkle",
  '<path fill="#ff9a28" d="M0 -58L14 -15L55 0L13 14L0 58L-14 14L-55 0L-13 -14Z"/><path fill="#fffcb4" d="M0 -43L9 -9L42 0L9 9L0 43L-9 9L-42 0L-9 -9Z"/><circle r="10" fill="white"/>',
);
save(
  "halo",
  '<defs><radialGradient id="a"><stop stop-color="#fff"/><stop offset=".38" stop-color="#71ffff" stop-opacity=".95"/><stop offset="1" stop-color="#599aff" stop-opacity="0"/></radialGradient></defs><circle r="60" fill="url(#a)"/>',
);
save(
  "rays",
  Array.from(
    { length: 24 },
    (_, i) =>
      `<path fill="${i % 2 ? "#b4efff" : "#ffecbc"}" opacity="${i % 2 ? 0.6 : 0.85}" transform="rotate(${i * 15})" d="M-1 0L-2 -${i % 3 ? 42 : 59}L2 -20L1 0Z"/>`,
  ).join(""),
);
mkdirSync(`${root}sprites/forms`, { recursive: true });
for (const [n, mon] of Object.entries(DEX)) {
  if (!Object.hasOwn(DEX, mon.parent) && !Object.values(DEX).some((m) => m.parent === +n)) continue;
  execFileSync("magick", [
    root + mon.front,
    "-channel",
    "RGB",
    "-fill",
    "#f7ffff",
    "-colorize",
    "100%",
    "+channel",
    "-strip",
    `PNG32:${root}sprites/forms/${n}.png`,
  ]);
}
