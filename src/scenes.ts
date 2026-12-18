import type { Context, NativeElement } from "gpui-kit";
import { div, image } from "gpui-kit";
import { arrival } from "./arrival.js";
import { captureScene } from "./capture.js";
import { foreground } from "./clock.js";
import { FOES, MOD } from "./data.js";
import { isNight } from "./daylight.js";
import { evolutionScene } from "./evolution.js";
import type { Game } from "./game.js";
import { variant } from "./party.js";
import type { Timeline } from "./timeline.js";
import type { Scene } from "./types.js";

const asset = (file: string) => image(`mods/${MOD}/sprites/${file}`);
const maps = [
  "",
  "meadow",
  "lava",
  "coast",
  "forest",
  "meadow",
  "snow",
  "meadow",
  "cave",
  "cave",
  "meadow",
  "aurora",
  "forest",
  "cave",
  "aurora",
  "lava",
  "aurora",
  "snow",
];
export function landscape(type: number, w: number, h: number) {
  const width = Math.max(w, Math.ceil((h * 8) / 3));
  return div()
    .absolute()
    .left(Math.floor((w - width) / 2))
    .top(Math.min(0, Math.round((h - (width * 3) / 8) / 2)))
    .w(width)
    .h(Math.ceil((width * 3) / 8))
    .child(
      asset(`bg-${maps[type]}${isNight() ? "-night" : ""}.png`)
        .w(width)
        .h(Math.ceil((width * 3) / 8)),
    );
}

// Timers only advance poses. Motion between them is handled by GPUI.
const timing = {
  arrival: [270, 260, 400, 400, 1150],
  catch: [
    250, 155, 135, 145, 130, 190, 160, 120, 145, 190, 135, 155, 240, 135, 155, 240, 135, 155, 290, 210, 300,
    1250,
  ],
  evolve: [480, 300, 240, 230, 210, 190, 170, 150, 135, 125, 110, 150, 165, 260, 370, 1350],
};
export function play(view: Game, cx: Context, timeline: Timeline) {
  const current = view.scenes[0];
  if (!current || !foreground()) return;
  const times = timing[current.kind];
  timeline.after(cx, current, times[current.frame ?? 0], (next) => {
    if (!foreground()) return;
    if (view.scenes[0] !== current) return;
    current.frame = (current.frame ?? 0) + 1;
    if (current.frame >= times.length) view.scenes.shift();
    next.notify();
  });
}

export function showScene(scene: Scene, w: number) {
  const f = scene.frame ?? 0,
    capture = scene.kind === "catch";
  const target = variant(FOES[scene.number], scene.number, scene.shiny, true);
  const root = div()
    .id("prize")
    .relative()
    .flex_none()
    .w(w)
    .h(130)
    .overflow_hidden()
    .bg("#211b48")
    .child(landscape(capture ? target.type : 11, w, 108));
  function sprite(id: string, el: NativeElement, x: number, y: number, size: number, alpha = 1, ms = 180) {
    const layer = div()
      .id(`${scene.kind}-prize-${id}`)
      .absolute()
      .left(x - size / 2)
      .top(y - size / 2)
      .w(size)
      .h(size)
      .opacity(alpha);
    for (const p of ["left", "top", "width", "height", "opacity"] as const)
      layer.transition(p, { duration: ms, easing: "ease-in-out" });
    root.child(layer.child(el.w(size).h(size)));
  }
  function stars(x: number, y: number, phase: number, r: number) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.05 + (0.9 * i) / 8),
        radius = (i % 2 ? 0.8 : 1) * r;
      const distance = phase ? radius : 3;
      sprite(
        `star${i}`,
        asset("sparkle.svg"),
        x + distance * Math.cos(a),
        y + distance * Math.sin(a) + (phase === 2 ? 8 : 0),
        phase === 1 ? (i % 2 ? 13 : 23) : 9,
        phase === 1 ? 1 : phase === 2 ? 0.75 : 0,
        300,
      );
    }
  }
  const stage = { root, sprite, stars, w, f, scene, asset, timing };
  const text =
    scene.kind === "arrival"
      ? arrival(stage, target)
      : capture
        ? captureScene(stage, target)
        : evolutionScene(stage);
  root.child(
    div()
      .absolute()
      .left(0)
      .top(106)
      .w(w)
      .h(24)
      .px(8)
      .bg("#201a38")
      .text_color("#fff1ac")
      .text_size(11)
      .font_semibold()
      .child((scene.demo ? "미리보기 · " : "") + text),
  );
  return root;
}
