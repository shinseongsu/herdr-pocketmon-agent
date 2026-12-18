import assert from "node:assert/strict";
import test from "node:test";
import { linkAgents } from "../dist/codemon/agents.js";
import { isNight, nextBoundary } from "../dist/codemon/daylight.js";
import { DEX } from "../dist/codemon/dex.js";
import { encounter, LEGENDARY_RATE, MYTHICAL_RATE, rarity } from "../dist/codemon/encounters.js";
import { Game } from "../dist/codemon/game.js";
import { effectiveness } from "../dist/codemon/matchup.js";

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
  assert.deepEqual(ids(game), [4, 7, 1, 158, 155, 152]);
  game.knockOut("s");
  assert.equal(game.member(agents[0]).wins, 1);
  const restored = new Game(storage);
  restored.sync([...agents].reverse());
  assert.deepEqual(ids(restored), ids(game));
  restored.party.members.push({ number: 384, wins: 0 });
  for (const a of agents) {
    restored.switchLead(a);
    assert.equal(restored.member(a).number, 384);
    restored.switchLead(a);
  }
  restored.command("partners");
  assert.equal(restored.member(agents[0]).number, 157);
  const team = linkAgents([agents[3], { address: "sub", space: "s" }], [{ address: "sub", parent: "a3" }]);
  game.assign(team);
  assert([152, 155, 158].includes(game.member(team[1]).number));
});
test("전설과 환상의 경계값 및 전 세대 386종 조우 검증", () => {
  const roll = (p, r = 0.5) => {
    const values = [p, r];
    return encounter({}, undefined, () => values.shift());
  };
  assert.equal(rarity(roll(0)), "mythical");
  assert.equal(rarity(roll(MYTHICAL_RATE)), "legendary");
  assert.equal(rarity(roll(MYTHICAL_RATE + LEGENDARY_RATE)), "normal");
  const all = new Set();
  for (const [p, count] of [
    [0, 4],
    [0.0005, 17],
    [0.5, 365],
  ]) {
    for (let i = 0; i < count; i++) all.add(roll(p, (i + 0.5) / count));
  }
  assert.equal(all.size, 386);
});
test("타입 상성은 두 타입에 적용하며 면역 상대도 돌파 가능하다", () => {
  assert.equal(effectiveness(3, DEX[4]), 2);
  assert.equal(effectiveness(2, DEX[7]), 0.5);
  assert.equal(effectiveness(5, DEX[130]), 4);
  assert.equal(effectiveness(4, DEX[6]), 0.25);
  assert.equal(effectiveness(5, DEX[74]), 0);
  const g = new Game(null);
  g.party.members = [{ number: 25, wins: 0 }];
  const a = { ...agents[0], app: "other" };
  const b = g.battle("s");
  b.number = "74";
  g.turn([a]);
  assert.equal(b.hp, 100);
  g.turn([a]);
  g.turn([a]);
  g.turn([a]);
  assert(b.hp < 100);
});
test("현지 시각 6시와 18시에 배경 전환", () => {
  assert.deepEqual(
    [0, 5, 6, 17, 18, 23].map((h) => isNight(h)),
    [true, true, false, false, true, true],
  );
  for (const hour of [5, 17]) assert.equal(nextBoundary(new Date(2026, 11, 18, hour, 59, 59)), 1000);
  assert.equal(nextBoundary(new Date(2026, 11, 18, 20)), 10 * 60 * 60 * 1000);
});
