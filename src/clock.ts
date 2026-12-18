import type { Context } from "gpui-kit";
import { window } from "herdr";
import { animation, stopMotion } from "./animation.js";
import type Codemon from "./main.js";
import type { Battle } from "./types.js";

export const foreground = () => {
  const win = window();
  return !!(win?.visible && win.active);
};

export function schedule(view: Codemon, cx: Context, working: boolean) {
  if (!working || !window()?.visible) {
    view.timeline.cancel(cx, "turn");
    return;
  }
  view.timeline.after(cx, "turn", 2400, (next) => {
    if (!window()?.visible) return;
    if (view.game.turn(view.team())) next.notify();
  });
}

export class MotionClock {
  private pending = new Map<Battle, unknown>();
  constructor(private view: Codemon) {}
  sync(cx: Context, b: Battle, visible: boolean, id: string) {
    if (!visible) stopMotion(b);
    const frame = animation(b);
    const timeline = this.view.timeline;
    if (this.pending.get(b) === frame?.key) return;
    timeline.cancel(cx, b);
    this.pending.delete(b);
    if (!frame) return;
    this.pending.set(b, frame.key);
    timeline.after(cx, b, frame.delay, (next) => {
      this.pending.delete(b);
      if (this.view.game.battles[id] !== b) return;
      const active = foreground() && this.view.cards.has(id);
      if (active) frame.step();
      else stopMotion(b);
      this.view.cards.refresh(next, id);
      this.sync(next, b, active, id);
    });
  }
}
