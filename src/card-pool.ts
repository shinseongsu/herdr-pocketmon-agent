import { type Context, div, type Entity, type NativeElement, View } from "gpui-kit";
import type { Timeline } from "./timeline.js";

interface Entry {
  draw: () => NativeElement;
  signature: string;
  entity?: Entity;
  dirty: boolean;
}

// GPUI consumes elements once. Retain child views, never their element trees.
export class CardPool {
  private entries = new Map<string, Entry>();
  constructor(private timeline: Timeline) {}
  has(id: string) {
    return this.entries.has(id);
  }
  refresh(cx: Context, id: string) {
    const entry = this.entries.get(id);
    if (entry?.entity) cx.notify(entry.entity);
    else cx.notify();
  }
  mount(cx: Context, id: string, height: number, signature: string, draw: Entry["draw"]) {
    let entry = this.entries.get(id);
    if (!entry) {
      entry = { draw, signature, dirty: true };
      this.entries.set(id, entry);
    }
    entry.draw = draw;
    if (entry.signature !== signature) {
      entry.signature = signature;
      entry.dirty = true;
    }
    if (entry.dirty) this.flush(cx);
    return entry.entity ?? div().flex_none().h(height);
  }
  prune(cx: Context, visible: Set<string>) {
    for (const [id, entry] of this.entries) {
      if (visible.has(id)) continue;
      this.entries.delete(id);
      if (entry.entity) this.timeline.after(cx, entry, 0, () => entry.entity?.release());
    }
  }
  private flush(cx: Context) {
    // Entity creation and notifications must happen outside render.
    this.timeline.after(cx, this, 0, (next) => {
      let mounted = false;
      for (const entry of this.entries.values()) {
        if (!entry.dirty) continue;
        entry.dirty = false;
        if (entry.entity) next.notify(entry.entity);
        else {
          entry.entity = (next as unknown as { new: (view: typeof View) => Entity }).new(
            class extends View {
              render() {
                return entry.draw();
              }
            },
          );
          mounted = true;
        }
      }
      if (mounted) next.notify();
    });
  }
}
