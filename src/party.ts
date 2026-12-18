import { DEX } from "./dex.js";
import type { DexId, Member, Party, Scene, Species } from "./types.js";

export const STARTERS = [1, 4, 7, 152, 155, 158, 252, 255, 258];
export const LIMIT = 6;
export const MIN_WINS = 10;
export const CATCH_RATE = 0.000001; // 0.0001%
export const EVOLVE_RATE = 0.05;
export const rollShiny = (random = Math.random) => random() < 1 / 4096;
export function variant<T extends Species & { tag?: string }>(
  mon: T,
  number: DexId,
  shiny?: boolean,
  wild = false,
): T {
  if (!shiny) return mon;
  const path = `custom/shiny/${number}`;
  return {
    ...mon,
    name: `★ ${mon.name}`,
    tag: `★ ${mon.tag}`,
    chip: "#966100",
    image: path + (wild ? "-image.png" : "-front.png"),
    sleep: `${path}-sleep.png`,
  };
}
const evolutions: Record<string, number[]> = {};
for (const [number, species] of Object.entries(DEX)) {
  if (!DEX[species.parent]) continue;
  evolutions[species.parent] ??= [];
  evolutions[species.parent].push(Number(number));
}

export function newParty(random = Math.random): Party {
  const number = STARTERS[Math.floor(random() * STARTERS.length)];
  return { wins: 0, members: [{ number, wins: 0 }], notice: "" };
}

export function victory(party: Party, defeated: DexId, random = Math.random, shiny = false) {
  const events = [];
  party.wins++;
  const caught = party.members.length < LIMIT && party.wins >= MIN_WINS && random() < CATCH_RATE;
  events.push(...train(party.members, random));
  if (caught) {
    party.members.push({ number: Number(defeated), wins: 0, shiny });
    events.unshift(`${shiny ? "★ 이로치 " : ""}${DEX[defeated].name} 포획 성공!`);
  }
  if (events.length) party.notice = events.join(" · ");
  return events;
}

export function prizes(before: number[], members: Member[], foe: DexId, shiny: boolean) {
  const scenes: Scene[] = [];
  if (members.length > before.length) scenes.push({ kind: "catch", number: foe, shiny });
  before.forEach((n, i) => {
    if (members[i].number !== n)
      scenes.push({ kind: "evolve", from: n, number: members[i].number, shiny: members[i].shiny });
  });
  return scenes;
}

export function train(members: Member[], random = Math.random) {
  const events: string[] = [];
  for (const member of members) {
    member.wins++;
    const options = evolutions[member.number];
    if (!options || member.wins < MIN_WINS || random() >= EVOLVE_RATE) continue;
    const before = member.number;
    member.number = options[Math.floor(random() * options.length)];
    member.wins = 0;
    events.push(`${DEX[before].name} → ${DEX[member.number].name} 진화!`);
  }
  return events;
}
