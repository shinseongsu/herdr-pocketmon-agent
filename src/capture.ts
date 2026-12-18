import { div } from "gpui-kit";
import { battlePose } from "./poses.js";
import type { Foe, Stage } from "./types.js";
export function captureScene({ root, sprite, stars, w, f, scene, asset }: Stage, target: Foe) {
  const x = Math.round(w * 0.6),
    done = f >= 19;
  const tilt = ({ 10: -1, 13: 1, 16: -1 } as Record<number, number>)[f] ?? 0;
  // Arc, flash, absorption, landing and a short rebound before the three checks.
  const bx = [16, x * 0.32, x * 0.6, x * 0.84, x][f] ?? x + tilt * 8;
  const by = [83, 41, 17, 16, 36, 39, 75, 60, 75][f] ?? (tilt ? 70 : 75);
  const ballSize = [20, 25, 27, 29, 30, 29, 28, 30][f] ?? 31;
  const angle = tilt * 28 || ([0, 90, 180, 270][f] ?? 0);
  root.child(
    div()
      .absolute()
      .left(0)
      .top(0)
      .w(w)
      .h(106)
      .bg("#151335")
      .opacity(f >= 9 && f < 19 ? 0.31 : 0.07)
      .id("dusk")
      .transition("opacity", 240),
  );
  root.child(
    div()
      .absolute()
      .left(x - 22)
      .top(87)
      .w(44)
      .h(7)
      .rounded_full()
      .bg("#21132d65"),
  );
  const wild = battlePose(
    scene.number,
    scene.shiny,
    true,
    f === 3 || f === 4 ? "ouch" : null,
    55,
    target.image,
  );
  sprite("wild", wild, x, f < 5 ? 54 : 38, f < 5 ? 55 : 3, f < 5 ? 1 : 0, 158);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      r = f === 4 ? 38 : 3;
    sprite(
      `dust${i}`,
      asset("sparkle.svg"),
      x + Math.cos(a) * r,
      43 + Math.sin(a) * r,
      12,
      f === 4 || f === 5 ? 1 : 0,
      140,
    );
  }
  sprite(
    "ring",
    asset("pulse.svg"),
    x,
    f < 6 ? 45 : 75,
    f === 4 || f === 19 ? 92 : f === 6 ? 54 : 10,
    [4, 6, 19].includes(f) ? 0.9 : 0,
    140,
  );
  sprite("glow", asset("radiance.svg"), x, 47, f === 4 ? 92 : 14, f === 4 ? 1 : 0, 100);
  sprite("success", asset("halo.svg"), x, 72, done ? 108 : 30, done ? 0.95 : 0, 250);
  sprite(
    "ball",
    asset(angle ? `ball-${angle}.svg` : "capture.svg"),
    bx,
    by,
    ballSize,
    1,
    [6, 8].includes(f) ? 120 : 115,
  );
  sprite("button", asset("lock.svg"), x, 75, done ? 10 : 2, done ? 1 : 0, 110);
  for (let i = 0; i < 3; i++) {
    const lit = f >= 11 + i * 3;
    root.child(
      div()
        .absolute()
        .left(x - 15 + i * 12)
        .top(96)
        .w(7)
        .h(5)
        .rounded(2)
        .bg(done ? "#63ffbb" : lit ? "#ffdf65" : "#24203c")
        .border(1)
        .border_color("#fffad6")
        .opacity(f >= 9 ? 1 : 0),
    );
  }
  stars(x, 72, f === 20 ? 1 : f === 21 ? 2 : 0, Math.min(66, w * 0.36));
  return done
    ? `${target.name} 포획 성공!`
    : f < 5
      ? "가라, 몬스터볼!"
      : f < 9
        ? "볼 안으로 빨려 들어갔다!"
        : `두근${"…".repeat(Math.min(3, Math.floor((f - 9) / 3) + 1))}`;
}
