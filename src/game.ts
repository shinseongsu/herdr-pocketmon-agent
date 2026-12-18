import type { Storage } from "gpui-kit";
import type { SpaceInfo, Status } from "herdr";
import { agentKey } from "./agents.js";
import { attack, counterattack } from "./combat.js";
import { FOES, josa, MONSTERS } from "./data.js";
import { encounter, rarity, rarityLabel } from "./encounters.js";
import { Partners, partnerKey } from "./partners.js";
import { LIMIT, newParty, prizes, rollShiny, train, variant, victory } from "./party.js";
import type { Agent, Battle, Custom, Foe, Monster, Overrides, Party, Progress, Scene } from "./types.js";

function readJson<T>(storage: Storage | null, key: string): Partial<T> {
  try {
    return JSON.parse(storage?.getItem(key) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export class Game {
  storage: Storage | null;
  scenes: Scene[] = [];
  battles: Record<string, Battle> = {};
  prev: Record<string, Status> = {};
  progress: Record<string, Progress>;
  party: Party;
  partners: Partners;
  leads = new Map<string, number>();
  mons: Record<string, Monster>;
  foes: Record<string, Foe>;
  constructor(storage: Storage | null) {
    this.storage = storage;
    this.partners = new Partners(storage);
    this.progress = readJson<Record<string, Progress>>(storage, "progress") as Record<string, Progress>;

    this.mons = Object.fromEntries(
      Object.entries(MONSTERS).map(([n, m]) => [n, { ...m, moves: FOES[n].moves }]),
    );
    this.foes = FOES;
    const saved = readJson<Party>(storage, "party-v1");
    const existing =
      Array.isArray(saved.members) &&
      saved.members.length &&
      saved.members.length <= LIMIT &&
      saved.members.every((m) => this.mons[m.number]);
    this.party =
      existing && saved.members
        ? { members: saved.members, notice: saved.notice ?? "", wins: saved.wins ?? 0 }
        : newParty();

    for (const [key, slot] of Object.entries(readJson<Record<string, number>>(storage, "leads-v1"))) {
      if (typeof slot === "number" && Number.isInteger(slot) && slot >= 0) this.leads.set(key, slot);
    }
    if (!existing && storage) this.saveParty();
  }
  customize(custom: Custom) {
    const merge = <T extends object>(base: Record<string, T>, over?: Overrides<T>): Record<string, T> =>
      Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...v, ...(over?.[k] ?? {}) }]));
    this.mons = merge(this.mons, custom.monsters);
    this.foes = merge(FOES, custom.foes);
  }
  saveParty() {
    this.storage?.setItem("party-v1", JSON.stringify(this.party));
  }

  member(a: Agent | { slot: number }) {
    const slot = "slot" in a ? a.slot : this.slotFor(a);
    if (slot === 0 && "address" in a) return this.partners.get(a) ?? this.party.members[0];
    return this.party.members[slot];
  }
  mon(a: Agent | { slot: number }) {
    const { number, shiny } = this.member(a);
    return variant(this.mons[number], number, shiny);
  }

  foe(b: Battle) {
    const foe = variant(this.foes[b.number], b.number, b.shiny, true);
    const kind = rarity(b.number);
    return kind === "normal"
      ? foe
      : {
          ...foe,
          tag: `${rarityLabel[kind]} · ${foe.tag}`,
          chip: kind === "mythical" ? ("#963fa4" as const) : ("#955707" as const),
        };
  }

  slotFor(a: Agent) {
    return (this.leads.get(agentKey(a)) ?? 0) % this.party.members.length;
  }

  // Keep each agent's lead stable across status changes, reordering and restarts.
  assign(list: Agent[]) {
    this.partners.assign(list);
    let changed = false;
    for (const agent of list) {
      const key = agentKey(agent);
      if (this.leads.has(key)) continue;
      this.leads.set(key, this.partners.get(agent) ? 0 : this.leads.size % this.party.members.length);
      changed = true;
    }
    if (changed) this.saveLeads();
  }

  saveLeads() {
    this.storage?.setItem("leads-v1", JSON.stringify(Object.fromEntries(this.leads)));
  }

  rotate(key: string) {
    const next = ((this.leads.get(key) ?? 0) + 1) % this.party.members.length;
    this.leads.set(key, next);
  }

  switchLead(agent: Agent) {
    const b = this.battle(agent.space);
    if (this.party.members.length < 2) {
      b.log = ["교대할 포켓몬이 없어요.", "두 마리부터 교대할 수 있어요."];
      return;
    }
    if (b.down) b.participants.delete(agentKey(agent));
    this.rotate(agentKey(agent));
    this.saveLeads();
    if (b.who === agent.address) b.fx = null;
    b.log = [
      `${this.mon({ ...agent, slot: this.slotFor(agent) }).name} 출전!`,
      "이 에이전트의 파트너를 교대했습니다.",
    ];
  }

  fighters(list: Agent[]) {
    return list.map((agent) => ({ ...agent, slot: this.slotFor(agent) }));
  }

  command(c: string, spaces: SpaceInfo[]) {
    if (c === "partners") {
      this.partners.enabled = !this.partners.enabled;
      this.partners.save();
    } else if (c === "rare") {
      if (!this.scenes.length)
        this.scenes.push(
          { kind: "arrival", number: 384, demo: true },
          { kind: "arrival", number: 151, demo: true },
        );
    } else if (c === "walk") {
      for (const { id } of spaces) {
        const b = this.battles[id];
        if (b && !b.celebration) b.celebration = { step: "jump", demo: true };
      }
    } else if (c === "preview") {
      if (!this.scenes.length)
        this.scenes.push(
          { kind: "catch", number: 25, demo: true },
          { kind: "evolve", from: 155, number: 156, demo: true },
        );
    } else if (c === "reset") {
      this.progress = {};
      this.battles = {};
      this.storage?.removeItem("progress");
    } else if (c === "reroll") {
      for (const s of spaces) this.reroll(s);
    }
  }

  reroll(s: SpaceInfo) {
    const b = this.battle(s.id);
    if (b.down) {
      b.lv++;
      this.save(s.id);
    }
    this.spawnFoe(b);
  }

  spawnFoe(b: Battle) {
    if (b.down && this.party.members.length > 1) {
      for (const key of b.participants) this.rotate(key);
      this.saveLeads();
    }
    b.participants.clear();
    b.starters.clear();
    b.celebration = undefined;
    b.number = encounter(this.battles, b.number);
    b.shiny = rollShiny();
    this.announce(b);
    const foe = this.foe(b);
    Object.assign(b, {
      hp: 100,
      counter: 1,
      down: false,
      fx: null,
      who: null,
      turn: 0,
      log: [`야생의 ${josa(foe.name, "이", "가")} 나타났다!`, `${foe.tag} · Lv.${b.lv}`],
    });
  }

  announce(b: Battle) {
    b.rustle = rarity(b.number) === "normal" ? { frame: 0 } : undefined;
    if (!b.rustle) this.scenes.push({ kind: "arrival", number: b.number, shiny: b.shiny });
  }
  participate(b: Battle, a: Agent) {
    b.participants.add(agentKey(a));
    const key = partnerKey(a);
    if (key && this.slotFor(a) === 0 && this.partners.get(a)) b.starters.add(key);
  }
  // ---- the battle ----

  battle(id: string) {
    if (!this.battles[id]) {
      const p = this.progress[id] ?? { lv: 1, ko: 0 };
      this.battles[id] = {
        participants: new Set(),
        starters: new Set(),
        shiny: rollShiny(),
        number: encounter(this.battles),
        hp: 100,
        lv: p.lv ?? 1,
        ko: p.ko ?? 0,
        turn: 0,
        attacks: 0,
        charge: {},
        down: false,
        fx: null,
        who: null,
        log: null,
        php: {},
        enemy: false,
        counter: 1,
        skill: null,
        beforeHit: 100,
        beforeCounter: 100,
      };
    }
    return this.battles[id];
  }

  save(id: string) {
    const b = this.battles[id];
    this.progress[id] = { lv: b.lv, ko: b.ko };
    this.storage?.setItem("progress", JSON.stringify(this.progress));
  }

  knockOut(id: string) {
    const b = this.battles[id];
    if (b.down) return;
    b.hp = 0;
    b.down = true;
    b.ko++;
    b.rustle = undefined;
    b.celebration = { step: "jump" };
    const before = this.party.members.map((m) => m.number);
    const events = victory(this.party, b.number, Math.random, b.shiny);
    this.scenes.push(...prizes(before, this.party.members, b.number, b.shiny));
    const personal = [...b.starters].map((key) => this.partners.members[key]).filter(Boolean);
    if (personal.length) {
      const numbers = personal.map((m) => m.number);
      events.push(...train(personal));
      this.scenes.push(...prizes(numbers, personal, b.number, b.shiny));
      this.partners.save();
      if (events.length) this.party.notice = events.join(" · ");
    }
    this.saveParty();
    if (events.length)
      b.log = [events[0], events.slice(1).join(" · ") || `파티 ${this.party.members.length}/${LIMIT}`];
    this.save(id);
  }

  // What changed since the last render: an agent finishing, asking, starting or resting.
  sync(list: Agent[]) {
    this.assign(list);
    for (const a of list) if (!this.battles[a.space]) this.announce(this.battle(a.space));
    const unfinished = new Set(
      list.filter((a) => a.status === "working" || a.status === "blocked").map((a) => a.space),
    );
    const seen: Record<string, Status> = {};
    for (const a of list) {
      seen[a.address] = a.status;
      if (a.status === "working" && !this.battle(a.space).down) this.participate(this.battle(a.space), a);
      const before = this.prev[a.address];
      if (!before || before === a.status) continue;
      const b = this.battle(a.space);
      const mon = this.mon(a).name,
        foe = this.foe(b).name;
      if (a.status === "done") {
        if (b.down) continue;
        this.participate(b, a);
        if (unfinished.has(a.space)) {
          b.log = [`${mon} 작업 완료!`, "다른 에이전트가 전투를 이어갑니다."];
          continue;
        }
        b.fx = null;
        b.log = [`${mon}의 마무리 일격!`, `${josa(foe, "이", "가")} 나가떨어졌다! 작업 완료!`];
        this.knockOut(a.space);
      } else if (a.status === "blocked") {
        b.fx = null;
        b.log = [
          `${josa(mon, "이", "가")} 당신의 지시를 기다린다!`,
          `${josa(foe, "은", "는")} 기세등등하다.`,
        ];
      } else if (a.status === "working") {
        b.log = [
          `${josa(mon, "이", "가")} 싸움에 뛰어들었다!`,
          b.down ? "다음 상대가 다가온다..." : `상대는 Lv.${b.lv} ${foe}.`,
        ];
      } else if (before === "working") {
        b.log = [`${josa(mon, "은", "는")} 숨을 고른다.`, ""];
      }
    }
    this.prev = seen;
  }

  turn(agents: Agent[]) {
    this.assign(agents);
    const bySpace = groupBySpace(agents);
    let any = false;
    for (const [id, group] of Object.entries(bySpace)) {
      const list = this.fighters(group);
      const working = list.filter((a) => a.status === "working");
      const b = this.battle(id);
      for (const a of list)
        if (a.status !== "working") b.php[a.address] = Math.min(100, (b.php[a.address] ?? 100) + 12);
      if (!working.length) continue;
      any = true;
      const foe = this.foe(b);
      if (b.down) {
        b.lv++;
        this.spawnFoe(b);
        this.save(id);
        continue;
      }
      for (const a of working) this.participate(b, a);
      b.rustle = undefined;
      b.turn++;
      if (b.turn % 3 === 0) counterattack(b, working, foe, this);
      else {
        attack(b, working, foe, this);
        if (b.hp <= 0) this.knockOut(id);
      }
    }
    return any;
  }
}

export function groupBySpace(agents: Agent[]) {
  const groups: Record<string, Agent[]> = {};
  for (const agent of agents) {
    groups[agent.space] ??= [];
    groups[agent.space].push(agent);
  }
  return groups;
}
