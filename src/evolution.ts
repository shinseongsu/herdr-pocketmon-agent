import { div } from "gpui-kit";
import { MONSTERS } from "./data.js";
import { variant } from "./party.js";
import { battlePose } from "./poses.js";
import type { Stage } from "./types.js";
export function evolutionScene({ root, sprite, stars, w, f, scene, asset, timing }: Stage) {
  if (scene.kind !== "evolve") throw Error("Expected evolution");
  const mid = w / 2;
  const old = variant(MONSTERS[scene.from], scene.from, scene.shiny);
  const next = variant(MONSTERS[scene.number], scene.number, scene.shiny);
  const reveal = f >= 13,
    pulse = f >= 2 && f < 12;
  const scale = f === 12 ? 78 : reveal ? (f === 13 ? 73 : 61) : pulse ? (f % 2 ? 65 : 45) : 54;
  const duration = Math.min(230, timing.evolve[Math.max(0, f - 1)] - 12);
  root.child(div().absolute().left(0).top(0).w(w).h(108).bg("#100c3dbb"));
  sprite(
    "halo",
    asset("halo.svg"),
    mid,
    54,
    f === 0 ? 48 : f === 12 ? 190 : scale * 2.1,
    f === 0 ? 0.25 : pulse ? 0.26 : 0.95,
    duration,
  );
  sprite(
    "rays",
    asset("rays.svg"),
    mid,
    54,
    reveal ? 176 : scale * 2.2,
    pulse ? 0.23 : f >= 1 ? 0.83 : 0,
    duration,
  );
  sprite("ring", asset("pulse.svg"), mid, 53, f % 2 ? 115 : 72, pulse ? 0.6 : 0, duration);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + f * 0.39,
      r = reveal ? 92 : f === 12 ? 7 : Math.max(30, 99 - f * 5);
    sprite(
      `orb${i}`,
      asset(i % 3 ? "sparkle.svg" : "halo.svg"),
      mid + r * Math.cos(a),
      54 + r * 0.55 * Math.sin(a),
      i % 3 ? 10 : 17,
      f === 0 || f === 15 ? 0 : 1,
      duration,
    );
  }
  const form = f % 2 ? scene.number : scene.from;
  const el = pulse
    ? asset(`forms/${form}.png`)
    : battlePose(
        scene.number,
        scene.shiny,
        false,
        f === 13 ? "flight" : f === 14 ? "impact" : null,
        scale,
        f < 12 ? old.image : next.image,
      );
  sprite("form", el, mid, 53, scale, 1, duration);
  sprite("flash", asset("radiance.svg"), mid, 53, f === 12 ? 187 : 30, f === 12 ? 1 : 0, 95);
  stars(mid, 56, f === 14 ? 1 : f === 15 ? 2 : 0, 54);
  return reveal ? `${old.name} → ${next.name} 진화!` : `${old.name}의 모습이 변하고 있다!`;
}
