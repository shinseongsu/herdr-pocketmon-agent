import type { Storage } from "gpui-kit";
import type { AgentInfo, SpaceInfo, Status } from "herdr";
import { attack, counterattack } from "./combat.js";
import { encounter, FOES, josa, MONSTERS, RANK } from "./data.js";
import { LIMIT, newParty, prizes, rollShiny, variant, victory } from "./party.js";
import type { Battle, Custom, Foe, Monster, Overrides, Party, Progress, Scene } from "./types.js";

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
  playing = false;
  battles: Record<string, Battle> = {};
  prev: Record<string, Status> = {};
  progress: Record<string, Progress>;
  party: Party;
  mons: Record<string, Monster>;
  foes: Record<string, Foe>;
  constructor(storage: Storage | null) {
    this.storage = storage;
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

  mon(a: AgentInfo | { slot: number }) {
    const { number, shiny } = this.party.members["slot" in a ? a.slot : 0];
    return variant(this.mons[number], number, shiny);
  }

  foe(b: Battle) {
    return variant(this.foes[b.number], b.number, b.shiny, true);
  }

  // Spaces share one roster. Each battle has its own HP and charge per party slot.
  fighters(list: AgentInfo[]) {
    const active = list.filter((a) => a.status === "working");
    const team = active.length ? active : [...list].sort((a, b) => RANK[a.status] - RANK[b.status]);
    return this.party.members.map((_, slot) => {
      const agent = team[slot % team.length];
      return { ...agent, slot, address: `${agent.space}-${slot}` };
    });
  }

  command(c: string, spaces: SpaceInfo[]) {
    if (c === "preview") {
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
    b.number = encounter(this.battles, b.number);
    b.shiny = rollShiny();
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

  // ---- the battle ----

  battle(id: string) {
    if (!this.battles[id]) {
      const p = this.progress[id] ?? { lv: 1, ko: 0 };
      this.battles[id] = {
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
    const before = this.party.members.map((m) => m.number);
    const events = victory(this.party, b.number, Math.random, b.shiny);
    this.saveParty();
    this.scenes.push(...prizes(before, this.party.members, b.number, b.shiny));
    if (events.length)
      b.log = [events[0], events.slice(1).join(" · ") || `파티 ${this.party.members.length}/${LIMIT}`];
    this.save(id);
  }

  // What changed since the last render: an agent finishing, asking, starting or resting.
  sync(list: AgentInfo[]) {
    const seen: Record<string, Status> = {};
    for (const a of list) {
      seen[a.address] = a.status;
      const before = this.prev[a.address];
      if (!before || before === a.status) continue;
      const b = this.battle(a.space);
      const mon = this.mon(a).name,
        foe = this.foe(b).name;
      if (a.status === "done") {
        if (b.down) continue;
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

  turn(agents: AgentInfo[]) {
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

export function groupBySpace(agents: AgentInfo[]) {
  const groups: Record<string, AgentInfo[]> = {};
  for (const agent of agents) {
    groups[agent.space] ??= [];
    groups[agent.space].push(agent);
  }
  return groups;
}
