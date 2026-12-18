import type { Context } from "gpui-kit";
import { window } from "herdr";
import type { Battle } from "./types.js";

export const WALK_TIME = 610;
const durations = { jump: 180, land: 150, out: WALK_TIME, back: WALK_TIME };
const nextStep = { jump: "land", land: "out", out: "back", back: null } as const;

// Begin after the final hit. A reroll or a fresh encounter cancels the old sequence.
export function celebrate(battle: Battle, cx: Context) {
  const event = battle.celebration;
  if (!event || event.scheduled || battle.fx) return;
  if (!window()?.visible) {
    battle.celebration = undefined;
    return;
  }
  event.scheduled = true;
  const advance = (ctx: Context) => {
    ctx.timer.after(durations[event.step], (next) => {
      if (battle.celebration !== event) return;
      const step = nextStep[event.step];
      if (!step || !window()?.visible) battle.celebration = undefined;
      else {
        event.step = step;
        advance(next);
      }
      next.notify();
    });
  };
  advance(cx);
}
