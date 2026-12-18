import { DEX } from "./dex.js";
import type { Battle, DexId } from "./types.js";

export const LEGENDARY_RATE = 0.001;
export const MYTHICAL_RATE = 0.0001;
const legendary = new Set([
  144, 145, 146, 150, 243, 244, 245, 249, 250, 377, 378, 379, 380, 381, 382, 383, 384,
]);
const mythical = new Set([151, 251, 385, 386]);

export function rarity(n: DexId) {
  if (mythical.has(Number(n))) return "mythical";
  if (legendary.has(Number(n))) return "legendary";
  return "normal";
}
export const rarityLabel = { legendary: "전설", mythical: "환상", normal: "" };
const pools = { normal: [] as string[], legendary: [] as string[], mythical: [] as string[] };
for (const n of Object.keys(DEX)) pools[rarity(n)].push(n);

// Roll a tier before choosing a species. Even a busy sidebar cannot inflate the rare rates.
export function encounter(battles: Record<string, Battle>, previous?: string, random = Math.random) {
  const roll = random();
  const tier =
    roll < MYTHICAL_RATE ? "mythical" : roll < MYTHICAL_RATE + LEGENDARY_RATE ? "legendary" : "normal";
  const used = new Set(Object.values(battles).map((b) => b.number));
  const choices = pools[tier].filter((n) => n !== previous);
  const free = choices.filter((n) => !used.has(n));
  const pool = free.length ? free : choices;
  return pool[Math.floor(random() * pool.length)];
}
