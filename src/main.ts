import { v_flex } from "gpui-base";
import type { AsyncContext, Context } from "gpui-kit";
import { div, View } from "gpui-kit";
import {
  agents,
  appHome,
  checking,
  nextCommand,
  readTextFile,
  settings,
  spaces,
  terminals,
  theme,
  window,
} from "herdr";
import { linkAgents } from "./agents.js";
import { card, row } from "./cards.js";
import { celebrate } from "./celebration.js";
import { schedule } from "./clock.js";
import { MOD, RANK } from "./data.js";
import { Game, groupBySpace } from "./game.js";
import { play, showScene } from "./scenes.js";
import { header, roster } from "./sidebar.js";
import type { Custom, Theme } from "./types.js";

const zoom = () => Number(settings()?.zoom ?? 1) || 1;

export default class Codemon extends View {
  declare game: Game;
  declare width: number;
  declare ticking: boolean;
  init(_props: unknown, cx: AsyncContext) {
    this.width = 268;
    this.ticking = false;
    this.game = new Game(checking() ? null : localStorage);
    if (checking()) return;
    this.loadCustom(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        const c = String((await nextCommand()) ?? "");
        this.game.command(c.startsWith(`${MOD}.`) ? c.slice(MOD.length + 1) : c, spaces());
        cx.notify();
      }
    });
  }

  // custom.json in the mod's folder (optional) swaps names, moves and pictures for your own:
  // { "monsters": { "4": { "name", "moves", "image", "sleep" } }, "foes": { "25": { "name", "tag", "moves", "image" } } }
  // image and sleep are files inside the mod's folder (PNG or SVG). See custom.example.json.
  loadCustom(cx: AsyncContext) {
    cx.spawn(async (cx) => {
      let custom: Custom | null;
      try {
        custom = JSON.parse((await readTextFile(`${appHome()}/mods/${MOD}/custom.json`)) ?? "null");
      } catch {
        custom = null;
      }
      if (!custom) return;
      this.game.customize(custom);
      cx.notify();
    });
  }

  render(cx: Context) {
    const game = this.game;
    const t = theme() as Theme;
    const all = linkAgents(agents(), terminals());
    const list = spaces();
    const live = !checking();
    const ids = new Set(list.map((s) => s.id));
    for (const id of Object.keys(game.battles)) if (!ids.has(id)) delete game.battles[id];
    game.sync(all);
    if (live) for (const b of Object.values(game.battles)) celebrate(b, cx);
    if (live && game.scenes.length && window()?.visible) play(game, cx);
    if (live && all.some((a) => a.status === "working") && window()?.visible !== false) schedule(this, cx);

    const bySpace = groupBySpace(all);
    const busy = list
      .filter((s) => bySpace[s.id])
      .map((s) => {
        const ag = bySpace[s.id];
        return {
          s,
          ag,
          rank: Math.min(...ag.map((a) => RANK[a.status] ?? 3)),
          since: Math.max(...ag.map((a) => a.since ?? 0)),
        };
      })
      .sort((a, b) => a.rank - b.rank || b.since - a.since);
    const quiet = list.filter((s) => !bySpace[s.id]);

    return v_flex()
      .id("codemon-root")
      .size_full()
      .bg(t.chrome)
      .overflow_hidden()
      .on_size_change((size, cx) => {
        const w = size.width / zoom();
        if (Math.abs(w - this.width) < 0.5) return;
        this.width = w;
        cx.notify();
      })
      .child(header(t, all, game.progress))
      .child(roster(t, game))
      .children(game.scenes.length ? [showScene(game.scenes[0], this.width)] : [])
      .child(
        div()
          .id("codemon-body")
          .flex_1()
          .min_h(0)
          .overflow_y_scroll()
          .child(
            v_flex()
              .p(6)
              .gap(6)
              .children(busy.map(({ s, ag }) => card(t, s, game, this.width, game.fighters(ag))))
              .children(quiet.map((s) => row(t, s, game, this.width))),
          ),
      );
  }
}
