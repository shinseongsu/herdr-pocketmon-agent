import type { Storage } from "gpui-kit";
import { agentKey, provider } from "./agents.js";
import { DEX } from "./dex.js";
import type { Agent, Member } from "./types.js";

const families = { Claude: [4, 7, 1], Codex: [158, 155, 152] };
export function partnerKey(a: Agent) {
  const name = provider(a);
  return name ? `${name}:${agentKey(a)}` : undefined;
}

// A provider-specific starter occupies the first slot. The original party is
// preserved and slots 2–6 always belong to the shared collection.
export class Partners {
  enabled = true;
  members: Record<string, Member> = {};
  private storage: Storage | null;
  constructor(storage: Storage | null) {
    this.storage = storage;
    try {
      const saved = JSON.parse(storage?.getItem("partners-v1") ?? "null");
      this.enabled = saved?.enabled !== false;
      this.members = saved?.members ?? {};
    } catch {
      this.members = {};
    }
  }
  save() {
    this.storage?.setItem("partners-v1", JSON.stringify({ enabled: this.enabled, members: this.members }));
  }
  assign(list: Agent[]) {
    if (!this.enabled) return;
    let changed = false;
    for (const a of list) {
      const name = provider(a),
        key = partnerKey(a);
      if (!name || !key || DEX[this.members[key]?.number]) continue;
      const choices = families[name];
      const count = Object.keys(this.members).filter((k) => k.startsWith(`${name}:`)).length;
      this.members[key] = { number: choices[count % choices.length], wins: 0 };
      changed = true;
    }
    if (changed) this.save();
  }
  get(a: Agent) {
    const key = partnerKey(a);
    return this.enabled && key ? this.members[key] : undefined;
  }
}
