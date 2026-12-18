import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { FOES } from "../src/data.ts";
import { DEX } from "../src/dex.js";
import { newParty, rollShiny, STARTERS, variant, victory } from "../src/party.ts";
import { signatureFor } from "../src/skills.ts";

const asset = (path) => readFileSync(new URL(`../assets/${path}`, import.meta.url));

test("386종 이미지 크기와 대표 기술이 모두 있다", () => {
  expect(Object.keys(DEX)).toHaveLength(386);
  for (const [n, entry] of Object.entries(DEX)) {
    for (const key of ["front", "sleep", "image"]) {
      const png = asset(entry[key]);
      expect(png.readUInt32BE(16)).toBe(key === "image" ? 48 : 32);
      expect(png.readUInt32BE(20)).toBe(key === "image" ? 48 : 32);
    }
    expect(signatureFor(FOES[n]).name).toBeTruthy();
  }
});

test("스타팅, 진화 분기와 포획 경계값", () => {
  for (const [i, n] of STARTERS.entries()) {
    const team = newParty(() => (i + 0.5) / 9);
    expect(team.members).toEqual([{ number: n, wins: 0 }]);
    for (let j = 0; j < 9; j++) victory(team, 25, () => 0);
    expect(team.members).toEqual([{ number: n, wins: 9 }]);
    victory(team, 25, () => 0.05);
    expect(team.members[0].number).toBe(n);
    victory(team, 25, () => 0.000001);
    expect(team.members).toEqual([{ number: n + 1, wins: 0 }]);
    victory(team, "25", () => 0.00000099999);
    expect(team.members[1]).toEqual({ number: 25, wins: 0, shiny: false });
    for (let j = 0; j < 30; j++) victory(team, 143, () => 0);
    expect(team.members).toHaveLength(6);
    expect(team.members[0].number).toBe(n + 2);
    expect(team.members[1].number).toBe(26);
  }
  const eevee = { wins: 9, members: [{ number: 133, wins: 9 }] };
  const rolls = [0.9, 0.01, 0.999];
  victory(eevee, 7, () => rolls.shift());
  expect(eevee.members[0].number).toBe(197);
});

test("이로치 확률, 포획과 진화, 모든 대체 이미지", () => {
  expect(rollShiny(() => 0)).toBe(true);
  expect(rollShiny(() => 1 / 4096)).toBe(false);
  const team = newParty(() => 0);
  team.wins = 9;
  victory(team, "25", () => 0, true);
  for (let i = 0; i < 10; i++) victory(team, 1, () => 0);
  expect(team.members[1]).toEqual({ number: 26, wins: 0, shiny: true });
  for (const [n, entry] of Object.entries(FOES)) {
    const wild = variant(entry, n, true, true);
    const ally = variant(entry, n, true);
    for (const path of [wild.image, ally.image, ally.sleep, `sprites/cast-${entry.type}.svg`]) {
      expect(asset(path).length).toBeGreaterThan(0);
    }
  }
});

test("386종 전투 시트는 방향별 4자세", () => {
  for (const n of Object.keys(DEX)) {
    const sheet = asset(`custom/battle/${n}.png`);
    expect(sheet.readUInt32BE(16)).toBe(192);
    expect(sheet.readUInt32BE(20)).toBe(192);
  }
});

test("걷기 GIF는 방향과 이로치별로 32×32", () => {
  for (const n of Object.keys(DEX)) {
    for (const direction of ["out", "back", "shiny-out", "shiny-back"]) {
      const gif = asset(`custom/walk/${n}-${direction}.gif`);
      expect(gif.toString("ascii", 0, 3)).toBe("GIF");
      expect(gif.readUInt16LE(6)).toBe(32);
      expect(gif.readUInt16LE(8)).toBe(32);
    }
  }
});
