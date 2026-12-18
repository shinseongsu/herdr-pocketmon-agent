import { expect, test } from "vitest";
import { linkAgents } from "../src/agents.ts";
import { isNight, nextBoundary } from "../src/daylight.ts";
import { DEX } from "../src/dex.js";
import { encounter, LEGENDARY_RATE, MYTHICAL_RATE, rarity } from "../src/encounters.ts";
import { Game } from "../src/game.ts";
import { effectiveness } from "../src/matchup.ts";

const agents = Array.from({ length: 6 }, (_, i) => ({
  address: `a${i}`,
  pane: `p${i}`,
  space: "s",
  app: i < 3 ? "claude-code" : "codex",
  status: "working",
}));
test("앱별 스타팅을 따로 저장하고 포획한 세 번째 세대도 함께 출전시킨다", () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
  const game = new Game(storage);
  game.party.members = [{ number: 157, wins: 85 }];
  game.sync(agents);
  const ids = (g) => agents.map((a) => g.member(a).number);
  expect(ids(game)).toEqual([4, 7, 1, 158, 155, 152]);
  game.knockOut("s");
  expect(game.member(agents[0]).wins).toBe(1);
  const restored = new Game(storage);
  restored.sync([...agents].reverse());
  expect(ids(restored)).toEqual(ids(game));
  restored.party.members.push({ number: 384, wins: 0 });
  for (const a of agents) {
    restored.switchLead(a);
    expect(restored.member(a).number).toBe(384);
    restored.switchLead(a);
  }
  restored.command("partners");
  expect(restored.member(agents[0]).number).toBe(157);
  const team = linkAgents([agents[3], { address: "sub", space: "s" }], [{ address: "sub", parent: "a3" }]);
  game.assign(team);
  expect([152, 155, 158].includes(game.member(team[1]).number)).toBeTruthy();
});
test("전설과 환상의 경계값 및 전 세대 386종 조우 검증", () => {
  const roll = (p, r = 0.5) => {
    const values = [p, r];
    return encounter({}, undefined, () => values.shift());
  };
  expect(rarity(roll(0))).toBe("mythical");
  expect(rarity(roll(MYTHICAL_RATE))).toBe("legendary");
  expect(rarity(roll(MYTHICAL_RATE + LEGENDARY_RATE))).toBe("normal");
  const all = new Set();
  for (const [p, count] of [
    [0, 4],
    [0.0005, 17],
    [0.5, 365],
  ]) {
    for (let i = 0; i < count; i++) all.add(roll(p, (i + 0.5) / count));
  }
  expect(all.size).toBe(386);
});
test("타입 상성은 두 타입에 적용하며 면역 상대도 돌파 가능하다", () => {
  expect(effectiveness(3, DEX[4])).toBe(2);
  expect(effectiveness(2, DEX[7])).toBe(0.5);
  expect(effectiveness(5, DEX[130])).toBe(4);
  expect(effectiveness(4, DEX[6])).toBe(0.25);
  expect(effectiveness(5, DEX[74])).toBe(0);
  const g = new Game(null);
  g.party.members = [{ number: 25, wins: 0 }];
  const a = { ...agents[0], app: "other" };
  const b = g.battle("s");
  b.number = "74";
  g.turn([a]);
  expect(b.hp).toBe(100);
  g.turn([a]);
  g.turn([a]);
  g.turn([a]);
  expect(b.hp < 100).toBeTruthy();
});
test("현지 시각 6시와 18시에 배경 전환", () => {
  expect([0, 5, 6, 17, 18, 23].map((h) => isNight(h))).toEqual([true, true, false, false, true, true]);
  for (const hour of [5, 17]) expect(nextBoundary(new Date(2026, 11, 18, hour, 59, 59))).toBe(1000);
  expect(nextBoundary(new Date(2026, 11, 18, 20))).toBe(10 * 60 * 60 * 1000);
});
