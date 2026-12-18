import { ScrollHandle, v_flex } from "gpui-base";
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
} from "herdr";
import { TeamCache } from "./agents.js";
import { CardPool } from "./card-pool.js";
import { card, layout, row } from "./cards.js";
import { foreground, MotionClock, schedule } from "./clock.js";
import { MOD, RANK } from "./data.js";
import { isNight, nextBoundary } from "./daylight.js";
import { Game, groupBySpace } from "./game.js";
import { play, showScene } from "./scenes.js";
import { header, roster } from "./sidebar.js";
import { Timeline } from "./timeline.js";
import type { Custom, Theme } from "./types.js";
import { inViewport } from "./viewport.js";

const zoom = () => Number(settings()?.zoom ?? 1) || 1;

export default class Codemon extends View {
  declare game: Game;
  declare width: number;
  declare timeline: Timeline;
  declare motions: MotionClock;
  declare cards: CardPool;
  declare scroll: ScrollHandle;
  declare cache: TeamCache;
  declare root: AsyncContext;
  declare offset: number;
  declare height: number;
  team() {
    return this.cache.read(agents(), terminals());
  }
  measure(cx: Context) {
    const y = this.scroll.offset().y;
    const h = this.scroll.viewport_size().height;
    if (h > 0 && (y !== this.offset || h !== this.height)) {
      this.offset = y;
      this.height = h;
      cx.notify();
    }
  }
  init(_props: unknown, cx: AsyncContext) {
    this.width = 268;
    this.root = cx;
    this.timeline = new Timeline();
    this.motions = new MotionClock(this);
    this.cards = new CardPool(this.timeline);
    this.scroll = ScrollHandle.new();
    this.cache = new TeamCache();
    this.offset = 0;
    this.height = 700;
    this.game = new Game(checking() ? null : localStorage);
    if (checking()) return;
    this.loadCustom(cx);
    function refreshDaylight(ctx: AsyncContext) {
      ctx.timer.after(nextBoundary(), (next) => {
        next.notify();
        refreshDaylight(next);
      });
    }
    refreshDaylight(cx);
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
    const all = this.team();
    const list = spaces();
    const live = !checking();
    const ids = new Set(list.map((s) => s.id));
    for (const id of Object.keys(game.battles)) if (!ids.has(id)) delete game.battles[id];
    game.sync(all);
    const active = live && foreground();
    if (live) {
      play(game, cx, this.timeline);
      schedule(
        this,
        cx,
        all.some((a) => a.status === "working"),
      );
    }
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
    const visible = new Set<string>();
    const style = [this.width, isNight(), t.foreground, t.muted, t.surface, t.raised, t.border, active];
    let top = 6;
    const items = [...busy, ...quiet.map((s) => ({ s, ag: [] }))].map(({ s, ag }) => {
      const height = ag.length ? layout(this.width, ag.length).height : 26;
      const shown = !live || inViewport(top, height, this.offset, this.height);
      top += height + 6;
      if (!shown) return div().flex_none().h(height);
      const b = game.battle(s.id);
      if (!ag.length) return row(t, s, game, this.width);
      visible.add(s.id);
      if (!live) return card(t, s, game, this.width, game.fighters(ag));
      this.motions.sync(cx, b, active, s.id);
      const signature = JSON.stringify([
        style,
        s.name,
        s.machine,
        s.active,
        b.number,
        b.shiny,
        b.lv,
        b.ko,
        b.hp,
        b.turn,
        b.log,
        b.php,
        b.charge,
        b.who,
        b.enemy,
        !!b.celebration,
        !!b.rustle,
        game.foe(b).image,
        ag.map((a) => [
          a.address,
          a.pane,
          a.parent,
          a.status,
          a.pane_name,
          a.provider,
          a.tab_name,
          game.mon(a).image,
        ]),
      ]);
      return this.cards.mount(cx, s.id, height, signature, () =>
        card(t, s, game, this.width, game.fighters(ag), () => this.root.notify()),
      );
    });
    if (live) {
      this.cards.prune(cx, visible);
      for (const [id, b] of Object.entries(game.battles))
        if (!visible.has(id)) this.motions.sync(cx, b, false, id);
    }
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
      .child(roster(t, game, all.find((a) => a.focused) ?? all.find((a) => a.status === "working") ?? all[0]))
      .children(active && game.scenes.length ? [showScene(game.scenes[0], this.width)] : [])
      .child(
        div()
          .id("codemon-body")
          .flex_1()
          .min_h(0)
          .overflow_y_scroll()
          .track_scroll(this.scroll)
          .on_size_change((_size, ctx) => this.measure(ctx))
          .on_scroll_wheel((_ev, ctx) => this.timeline.after(ctx, "scroll", 16, (next) => this.measure(next)))
          .child(
            v_flex()
              .p(6)
              .gap(6)
              .on_size_change((_size, ctx) => this.measure(ctx))
              .children(items),
          ),
      );
  }
}
