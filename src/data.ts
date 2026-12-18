import type { Color } from "gpui-kit";
import { DEX } from "./dex.js";
import type { Battle, Foe } from "./types.js";
// The mod's folder name: every path to its own files is built from it.
export const MOD = "codemon";

export const MONSTERS = Object.fromEntries(
  Object.entries(DEX).map(([number, entry]) => [number, { ...entry, key: number, image: entry.front }]),
);

// Primary type IDs follow the source atlas.
const types: [string, Color, ...string[]][] = [
  ["", "#000000"],
  ["노말", "#756d62", "몸통박치기", "전광석화"],
  ["불꽃", "#c24b28", "불꽃세례", "화염방사"],
  ["물", "#2475af", "물대포", "물의파동"],
  ["풀", "#488034", "잎날가르기", "기가드레인"],
  ["전기", "#996900", "전기쇼크", "10만볼트"],
  ["얼음", "#247e91", "얼다바람", "냉동빔"],
  ["격투", "#a33e35", "안다리걸기", "깨트리기"],
  ["독", "#89459b", "독침", "오물폭탄"],
  ["땅", "#906330", "모래지옥", "지진"],
  ["비행", "#6261aa", "바람일으키기", "날개치기"],
  ["에스퍼", "#ba3869", "염동력", "사이코키네시스"],
  ["벌레", "#657a1d", "벌레의저항", "흡혈"],
  ["바위", "#866c34", "돌떨구기", "스톤샤워"],
  ["고스트", "#65498c", "섀도볼", "놀래키기"],
  ["드래곤", "#5d4fc3", "용의숨결", "용의파동"],
  ["악", "#524653", "물기", "속여때리기"],
  ["강철", "#536681", "아이언테일", "메탈클로"],
];
export const FOES: Record<string, Foe> = Object.fromEntries(
  Object.entries(DEX).map(([number, entry]) => {
    const [type, chip, ...moves] = types[entry.type];
    const tag = `#${number.padStart(3, "0")} ${type}`;
    const [sky, ground]: [Color, Color] = [2, 7, 9, 13].includes(entry.type)
      ? ["#ffe2bc", "#dca877"]
      : [3, 6, 10, 17].includes(entry.type)
        ? ["#d9f3ff", "#8bc8df"]
        : [8, 11, 14, 15, 16].includes(entry.type)
          ? ["#ede1ff", "#bea4de"]
          : ["#e6f5d3", "#a0cb83"];
    return [number, { ...entry, tag, chip, moves, sky, ground }];
  }),
);
const numbers = Object.keys(FOES);
export function encounter(battles: Record<string, Battle>, previous?: string) {
  const used = new Set(Object.values(battles).map((b) => b.number));
  const free = numbers.filter((n) => !used.has(n) && n !== previous);
  const pool = free.length ? free : numbers.filter((n) => n !== previous);
  return pool[Math.floor(Math.random() * pool.length)];
}

export const RANK = { blocked: 0, done: 1, working: 2, idle: 3 };
export const STATUS_TEXT = { working: "전투 중", blocked: "지시 대기", done: "승리", idle: "휴식 중" };

// Korean particles: josa("모닥이", "이", "가") gives "모닥이가", by the word's final consonant.
export function josa(word: string, withFinal: string, without: string) {
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return word + without;
  return word + ((code - 0xac00) % 28 ? withFinal : without);
}

export const pick = <T>(list: T[], n: number) => list[((n % list.length) + list.length) % list.length];
