import assert from "node:assert/strict";
import test from "node:test";
import { Game } from "../dist/codemon/game.js";
import { prizes } from "../dist/codemon/party.js";

function fixture() {
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
  return { game: new Game(storage), storage };
}
const agent = { address: "A", space: "one", status: "working" };

test("스페이스마다 상대와 HP를 분리하고 파티는 공유한다", () => {
  const { game } = fixture();
  const a = game.battle("one"),
    b = game.battle("two");
  assert.notEqual(a.number, b.number);
  a.number = "25";
  game.turn([agent]);
  assert(a.hp < 100);
  assert.equal(b.hp, 100);
  assert.equal(game.turn([{ ...agent, status: "idle" }]), false);
  game.reroll({ id: "one" });
  assert.equal(a.hp, 100);
  assert.equal(game.party.wins, 0);
});
test("세 번째 턴에는 상대가 반격하고 세 번째 공격에는 대표 기술을 쓴다", () => {
  const { game } = fixture();
  const b = game.battle("one");
  b.number = "25";
  for (let i = 0; i < 3; i++) game.turn([agent]);
  assert(b.enemy && b.php[agent.address] < 100);
  game.turn([agent]);
  assert(!b.enemy && b.skill.name);
  assert.equal(b.charge[agent.address], 0);
});
test("한 상대의 KO는 한 번만 저장되고 재시작 후에도 남는다", () => {
  const { game, storage } = fixture();
  game.sync([agent]);
  game.battle("one").number = "25";
  game.battle("one").hp = 1;
  game.turn([agent]);
  game.sync([{ ...agent, status: "done" }]);
  const next = new Game(storage);
  assert.equal(next.party.wins, 1);
  assert.equal(next.battle("one").ko, 1);
  assert.deepEqual(next.party, game.party);
});
test("미리보기는 전적과 파티를 변경하지 않는다", () => {
  const { game } = fixture();
  const party = structuredClone(game.party);
  game.command("preview");
  game.command("preview");
  assert.deepEqual(
    game.scenes.map((s) => s.kind),
    ["catch", "evolve"],
  );
  assert.deepEqual(game.party, party);
  assert.deepEqual(game.progress, {});
});
test("한 전투에서 포획 후 여러 진화를 순서대로 보여준다", () => {
  const queue = prizes([1, 4], [{ number: 2 }, { number: 5, shiny: true }, { number: 25 }], 25, true);
  assert.deepEqual(
    queue.map((s) => s.number),
    [25, 2, 5],
  );
  assert(queue[0].shiny && queue[2].shiny);
});

import { focusTarget, linkAgents } from "../dist/codemon/agents.js";

const parent = { ...agent, pane: "p1" };
const sub = { ...agent, address: "S", pane: "", space: "" };
const links = [
  { address: "S", parent: "shell" },
  { address: "shell", parent: "A" },
];

test("서브에이전트를 부모 공간에 표시하고 원래 터미널로 이동한다", () => {
  const team = linkAgents([sub, parent], links);
  assert.deepEqual(
    team.map((a) => a.address),
    ["A", "S"],
  );
  assert.equal(team[1].space, "one");
  assert.equal(team[1].parent, "A");
  assert.deepEqual(focusTarget(team[0]), { command: "pane.focus", args: { pane: "p1" } });
  assert.deepEqual(focusTarget(team[1]), { command: "agent.focus", args: { terminal: "S" } });
  const { game } = fixture();
  game.sync(team);
  assert.equal(game.fighters(team).length, 2);
  game.sync([team[0], { ...team[1], status: "done" }]);
  assert.equal(game.party.wins, 0);
  game.sync(team.map((a) => ({ ...a, status: "done" })));
  assert.equal(game.party.wins, 1);
  assert.equal(game.battle("one").celebration.step, "jump");
});

test("참여한 에이전트만 다음 상대부터 자동 교대하고 수동 교대도 저장한다", () => {
  const { game, storage } = fixture();
  game.party.members = [
    { number: 1, wins: 0 },
    { number: 4, wins: 0 },
    { number: 7, wins: 0 },
  ];
  const idle = { ...agent, address: "B", pane: "p2", status: "idle" };
  const team = [parent, idle];
  game.sync(team);
  assert.deepEqual(
    game.fighters(team).map((a) => a.slot),
    [0, 1],
  );
  game.battle("one").number = "25";
  game.battle("one").hp = 1;
  game.turn(team);
  assert.equal(game.slotFor(parent), 0);
  game.turn(team);
  assert.equal(game.slotFor(parent), 1);
  assert.equal(game.slotFor(idle), 1);
  assert.equal(game.battle("one").celebration, undefined);
  game.switchLead(game.fighters(team)[0]);
  assert.equal(game.slotFor(parent), 2);
  assert.equal(game.slotFor(idle), 1);
  assert.equal(new Game(storage).slotFor(parent), 2);
  game.switchLead(parent);
  assert.equal(game.slotFor(parent), 0);
});

test("파티 한 마리일 때 에이전트별 체력과 기술 게이지가 분리된다", () => {
  const { game } = fixture();
  const team = linkAgents([parent, sub], links);
  game.sync(team);
  game.turn(team);
  game.turn(team);
  assert.deepEqual(game.battle("one").charge, { A: 1, S: 1 });
  game.switchLead(parent);
  assert.equal(game.party.members.length, 1);
  assert.equal(game.slotFor(parent), 0);
});

test("풀숲 연출은 교체와 전투를 방해하지 않는다", async () => {
  const { animation, hidden } = await import("../dist/codemon/animation.js");
  const { game } = fixture();
  const a = game.battle("one");
  a.number = "25";
  game.announce(a);
  const old = animation(a);
  game.announce(a);
  old.step();
  assert.equal(a.rustle.frame, 0);
  assert(hidden(a));
  for (let i = 0; i < 4; i++) animation(a).step();
  assert(!hidden(a));
  while (a.rustle) animation(a).step();
  game.announce(a);
  game.turn([agent]);
  assert.equal(a.rustle, undefined);
  a.number = "151";
  game.announce(a);
  assert(!hidden(a));
  assert.equal(game.scenes.at(-1).kind, "arrival");
});
