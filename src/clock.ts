import type { Context } from "gpui-kit";
import { agents, terminals, window } from "herdr";
import { linkAgents } from "./agents.js";
import type Codemon from "./main.js";
import { FLIGHT, IMPACT, WINDUP } from "./motion.js";
import type { Battle, Phase } from "./types.js";

const TURN = 2400;
const phases: { delay: number; next: Partial<Record<Phase, Phase | null>> }[] = [
  { delay: WINDUP, next: { hit: null, charge: "flight" } },
  { delay: FLIGHT, next: { flight: "impact" } },
  { delay: IMPACT, next: { impact: null } },
];

// One clock for all spaces. Stop when no card needs the next pose.
function advance(cx: Context, battles: Battle[], index = 0) {
  const phase = phases[index];
  if (!phase || !battles.some((b) => b.fx && b.fx in phase.next)) return;
  cx.timer.after(phase.delay, (next) => {
    if (!window()?.visible) {
      for (const battle of battles) battle.fx = null;
      return;
    }
    let changed = false;
    for (const battle of battles) {
      if (!battle.fx) continue;
      const fx = phase.next[battle.fx];
      if (fx === undefined) continue;
      battle.fx = fx;
      changed = true;
    }
    if (changed) next.notify();
    advance(next, battles, index + 1);
  });
}

export function schedule(view: Codemon, cx: Context) {
  if (view.ticking) return;
  view.ticking = true;
  cx.timer.after(TURN, (next) => {
    view.ticking = false;
    const win = window();
    if (!win?.visible || !view.game.turn(linkAgents(agents(), terminals()))) return;
    const battles = Object.values(view.game.battles);
    if (!win.active) {
      for (const b of battles) if (b.fx !== "charge") b.fx = null;
    }
    next.notify();
    advance(next, battles);
    schedule(view, next);
  });
}
