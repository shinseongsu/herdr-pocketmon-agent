import { h_flex, v_flex } from "gpui-base";
import { div, image } from "gpui-kit";
import type { SpaceInfo } from "herdr";
import { run } from "herdr";
import { bar, creature, critter } from "./actors.js";
import { hidden } from "./animation.js";
import { josa, MOD } from "./data.js";
import { effects } from "./effects.js";
import type { Game } from "./game.js";
import { FOE, lane, PARTY_TOP, ROW, SLOT } from "./motion.js";
import { landscape } from "./scenes.js";
import type { Fighter, Theme } from "./types.js";

const INK = "#2a2433";
const PAPER = "#fffdf5";
export function layout(width: number, count: number) {
  const perRow = Math.max(1, Math.floor((width - 26) / SLOT));
  const arena = PARTY_TOP + Math.max(1, Math.ceil(count / perRow)) * ROW;
  return { perRow, arena, height: arena + 58 };
}
export function card(
  t: Theme,
  s: SpaceInfo,
  game: Game,
  width: number,
  list: Fighter[],
  refresh?: () => void,
) {
  const b = game.battle(s.id);
  const foe = game.foe(b);
  const W = width - 12,
    AW = W - 2;
  const { perRow, arena: AH } = layout(width, list.length);
  const fighting = list.some((a) => a.status === "working");
  const pending = !b.enemy && (b.fx === "charge" || b.fx === "flight");
  const hp = pending ? b.beforeHit : b.hp;
  const down = b.down && !pending;
  const hiding = hidden(b);
  const log = hiding
    ? ["풀숲이 흔들린다…", "무언가 다가오고 있다!"]
    : (b.log ?? [
        `${josa(foe.name, "이", "가")} 길을 막고 있다!`,
        fighting ? "전투 시작!" : "에이전트가 일하면 싸움이 시작된다.",
      ]);
  const boxW = Math.max(70, Math.min(150, AW - FOE - 34));

  const info = v_flex()
    .absolute()
    .left(6)
    .top(6)
    .w(boxW)
    .px(5)
    .py(3)
    .gap(3)
    .rounded(4)
    .bg(PAPER)
    .border(1)
    .border_color(INK)
    .child(
      h_flex()
        .gap(4)
        .items_center()
        .justify_between()
        .child(div().min_w(0).truncate().text_size(10.5).font_semibold().text_color(INK).child(foe.name))
        .child(div().flex_none().text_size(9.5).text_color("#6b6478").child(`Lv.${b.lv}`)),
    )
    .child(bar(`hp-${s.id}`, boxW - 12, 5, hp))
    .child(
      div()
        .text_size(9)
        .text_color("#6b6478")
        .child(down ? "기절" : `HP ${Math.ceil(hp)}/100 · KO ${b.ko}`),
    );

  const arena = div()
    .relative()
    .w(AW)
    .h(AH)
    .bg(foe.sky)
    .overflow_hidden()
    .child(landscape(foe.type, AW, AH))
    .children(hiding ? [] : [info])
    .children(creature(game, s.id, b.number, b, AW - FOE - 14, down))
    .children(
      list.map((a, i) => {
        const { left, top, distance } = lane(i, list.length, perRow, AW);
        return critter(game, a, b, left, top, distance, refresh);
      }),
    )
    .children(effects(foe, s.id, b, list, perRow, AW));

  const plate = h_flex()
    .h(22)
    .px(6)
    .gap(6)
    .items_center()
    .justify_between()
    .bg(t.raised)
    .child(
      div()
        .min_w(0)
        .truncate()
        .text_size(11.5)
        .font_semibold()
        .text_color(s.active ? t.foreground : t.muted)
        .child(s.machine ? `${s.name} @${s.machine}` : s.name),
    )
    .child(
      div()
        .flex_none()
        .h(14)
        .px(5)
        .rounded(3)
        .bg(foe.chip)
        .text_size(9.5)
        .font_semibold()
        .text_color("#ffffff")
        .child(hiding ? "???" : foe.tag),
    );

  return v_flex()
    .id(`card-${s.id}`)
    .flex_none()
    .w(W)
    .rounded(6)
    .border(1)
    .border_color(s.active ? foe.chip : t.border)
    .bg(t.surface)
    .overflow_hidden()
    .cursor_pointer()
    .tooltip(hiding ? "풀숲이 흔들린다…" : `${foe.name} · 우클릭: 다른 포켓몬 만나기`)
    .on_click(() => run("space.select", { id: s.id }))
    .on_mouse_down("right", (_e, cx) => {
      cx.stop_propagation();
      game.reroll(s);
      if (refresh) refresh();
      else cx.notify();
    })
    .child(plate)
    .child(arena)
    .child(
      v_flex()
        .h(34)
        .px(6)
        .justify_center()
        .gap(1)
        .child(div().truncate().text_size(10.5).text_color(t.foreground).child(log[0]))
        .child(
          div()
            .truncate()
            .text_size(10.5)
            .text_color(t.muted)
            .child(log[1] || " "),
        ),
    );
}

// A space with no agents: its creature waits.
export function row(t: Theme, s: SpaceInfo, game: Game, width: number) {
  const foe = game.foe(game.battle(s.id));
  return h_flex()
    .id(`row-${s.id}`)
    .flex_none()
    .w(width - 12)
    .h(26)
    .px(6)
    .gap(6)
    .items_center()
    .rounded(5)
    .border(1)
    .border_color(s.active ? foe.chip : t.border)
    .bg(t.surface)
    .hover((el) => el.bg(t.hover))
    .cursor_pointer()
    .tooltip(`${josa(foe.name, "이", "가")} 기다리는 중 · 우클릭: 다른 포켓몬 만나기`)
    .on_click(() => run("space.select", { id: s.id }))
    .on_mouse_down("right", (_e, cx) => {
      cx.stop_propagation();
      game.reroll(s);
      cx.notify();
    })
    .child(image(`mods/${MOD}/${foe.image}`).flex_none().w(16).h(16))
    .child(
      div()
        .flex_1()
        .min_w(0)
        .truncate()
        .text_size(11.5)
        .text_color(s.active ? t.foreground : t.muted)
        .child(s.name),
    )
    .child(div().flex_none().text_size(9.5).text_color(t.dim).child(foe.tag));
}
