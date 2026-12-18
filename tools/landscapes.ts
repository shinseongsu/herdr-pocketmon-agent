// Pixel landscapes at two screen pixels per tile. No per-frame drawing in the mod.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const palettes = {
  meadow: "70bfed b8eeff fff8cf 87c9a0 53a17d 327966 bce277 95ce66 73b853 eaff98",
  forest: "7dc6b6 c7efd1 fff4b6 73b594 438575 225557 96ce72 66af66 368566 d3f686",
  coast: "48ade4 98eaff fff8d3 7abcca 4995b8 24648f 44ccc8 38adcb f6cd82 fff5b9",
  snow: "a699de f1dafa fffce8 b4b9e0 848fbe 55629b e8f8ff c7e8fa 99c9ed ffffff",
  lava: "9c3759 ff9061 ffe08b a64b47 703449 3e2940 ffad38 e85229 703947 ffe66d",
  cave: "211c47 78578d eec9ff 594076 433267 271f4d 9176bf 6e579c 4a396e 6af7ee",
  aurora: "171649 6747af ffefba 835acb 514197 302567 9466dd 614195 47347f eac6ff",
};
for (const moonlit of [false, true])
  for (const [name, hex] of Object.entries(palettes)) {
    let seed = 123;
    const rand = (n: number) => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor((seed / 2147483647) * n);
    };
    const [sky, haze, light, far, mid, dark, grass, land, base, shine] = hex.split(" ").map((h, i) => {
      const rgb = Buffer.from(h, "hex");
      if (!moonlit) return rgb;
      if (i < 3) return Buffer.from(["101538", "595795", "fff1bc"][i], "hex");
      return Buffer.from([rgb[0] * 0.45 + 8, rgb[1] * 0.48 + 9, rgb[2] * 0.6 + 39]);
    });
    const w = 144,
      h = 54,
      pixels = Buffer.alloc(w * h * 3);
    function rect(x: number, y: number, a: number, b: number, c: Buffer) {
      for (let j = Math.max(0, y); j < Math.min(h, y + b); j++)
        if (x < w && x + a > 0)
          pixels.fill(c, (j * w + Math.max(0, x)) * 3, (j * w + Math.min(w, x + a)) * 3);
    }
    function oval(x: number, y: number, r: number, t: number, c: Buffer) {
      for (let j = -t; j <= t; j++) {
        const k = Math.round(r * Math.sqrt(1 - (j * j) / (t * t)));
        rect(x - k, y + j, k * 2 + 1, 1, c);
      }
    }
    const night = name === "aurora" || name === "cave",
      hot = name === "lava",
      sea = name === "coast",
      ice = name === "snow";
    for (let y = 0; y < h; y++)
      rect(
        0,
        y,
        w,
        1,
        Buffer.from([...sky].map((a, i) => a + (haze[i] - a) * Math.min(1, Math.floor(y / 4) / 5))),
      );
    if (night || moonlit) {
      for (let i = 0; i < 95; i++) rect(rand(w), rand(32), 1, 1, i % 3 ? light : shine);
    }
    if (name !== "cave") {
      oval(93, 10, 6, 6, light);
      if (night || moonlit) oval(96, 8, 5, 5, sky);
      else
        for (let i = 0; i < 9; i++) {
          const x = rand(w),
            y = 4 + rand(13);
          rect(x, y, 13, 1, light);
          rect(x + 4, y - 2, 5, 2, light);
          rect(x + 8, y - 1, 8, 1, light);
        }
    }
    for (let x = 0; x < w; x++) {
      const y = Math.floor(19 + 4 * Math.sin(x * 0.13) + 2 * Math.cos(x * 0.34));
      rect(x, y, 1, 20, far);
      rect(x, Math.floor(22 + Math.sin(x * 0.22) * 3), 1, 17, mid);
    }
    if (hot || ice)
      for (const peak of [14, 68, 108, 140]) {
        for (let i = 0; i < 20; i++) {
          const k = i + 3;
          rect(peak - k, 7 + i, k * 2, 1, mid);
          rect(peak + Math.floor(i / 4), 7 + i, k, 1, dark);
          if (i < 4) rect(peak - k, 7 + i, k * 2, 1, hot ? grass : shine);
          if (hot && i > 1) rect(peak - i + rand(2), 7 + i, 2, 1, land);
        }
      }
    if (name === "cave") for (let i = 0; i < w; i += 4) rect(i, 0, 4, 3 + rand(12), dark);
    if (!hot && !sea)
      for (let i = 0; i < w; i += 3 + rand(5)) {
        const y = 26 + rand(4),
          r = 3 + rand(4);
        if (name === "forest" || ice) {
          rect(i, y - r * 2, 2, r * 2, dark);
          for (let t = 0; t < 3; t++) {
            const z = y - 3 - t * 3;
            for (let k = 0; k < 5; k++)
              rect(i - k, z + k - r, 2 * k + 1, 1, k < 2 && ice ? shine : t % 2 ? mid : dark);
          }
        } else {
          oval(i, y, r, r, dark);
          oval(i - 1, y - 2, r - 1, r - 2, mid);
        }
      }
    rect(0, 27, w, 27, grass);
    rect(0, 30, w, 24, land);
    for (let i = 0; i < 95; i++) rect(rand(w), 27 + rand(13), 1 + rand(7), 1, i % 4 ? grass : shine);
    for (let x = 0; x < w; x++) {
      const y = 37 + Math.floor(2 * Math.sin(x / 13));
      rect(x, y, 1, 20, base);
      rect(x, y, 1, 1, sea ? shine : dark);
    }
    for (let i = 0; i < 52; i++) {
      const x = rand(w),
        y = 40 + rand(14);
      rect(x, y, 1 + rand(5), 1, i % 2 ? mid : land);
      if ((name === "forest" || name === "meadow") && i % 4 === 0) {
        rect(x, y - 2, 1, 2, dark);
        rect(x - 1, y - 3, 3, 1, light);
      }
    }
    if (night)
      for (const x of [4, 43, 59, 62, 97, 137]) {
        const z = 6 + rand(8);
        for (let i = 0; i < z; i++) {
          const k = Math.min(i, 3);
          rect(x - k, 34 - z + i, k + 1, 1, shine);
          rect(x + 1, 34 - z + i, k, 1, grass);
        }
      }
    if (hot) for (let i = 0; i < 36; i++) rect(rand(w), rand(29), 1, rand(2) + 1, shine);
    const out = fileURLToPath(
      new URL(`../assets/sprites/bg-${name}${moonlit ? "-night" : ""}.png`, import.meta.url),
    );
    execFileSync("magick", ["-size", `${w}x${h}`, "-depth", "8", "rgb:-", "-sample", "200%", "-strip", out], {
      input: pixels,
    });
  }
