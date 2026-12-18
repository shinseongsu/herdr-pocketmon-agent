import { expect, test } from "vitest";
import { focusTarget, linkAgents } from "../src/agents.ts";
import { animation, hidden } from "../src/animation.ts";
import { Game } from "../src/game.ts";
import { prizes } from "../src/party.ts";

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
  expect(a.number).not.toBe(b.number);
  a.number = "25";
  game.turn([agent]);
  expect(a.hp < 100).toBeTruthy();
  expect(b.hp).toBe(100);
  expect(game.turn([{ ...agent, status: "idle" }])).toBe(false);
  game.reroll({ id: "one" });
  expect(a.hp).toBe(100);
  expect(game.party.wins).toBe(0);
});
test("세 번째 턴에는 상대가 반격하고 세 번째 공격에는 대표 기술을 쓴다", () => {
  const { game } = fixture();
  const b = game.battle("one");
  b.number = "25";
  for (let i = 0; i < 3; i++) game.turn([agent]);
  expect(b.enemy && b.php[agent.address] < 100).toBeTruthy();
  game.turn([agent]);
  expect(b.enemy && b.skill.name).toBeFalsy();
  expect(b.charge[agent.address]).toBe(0);
});
test("한 상대의 KO는 한 번만 저장되고 재시작 후에도 남는다", () => {
  const { game, storage } = fixture();
  game.sync([agent]);
  game.battle("one").number = "25";
  game.battle("one").hp = 1;
  game.turn([agent]);
  game.sync([{ ...agent, status: "done" }]);
  const next = new Game(storage);
  expect(next.party.wins).toBe(1);
  expect(next.battle("one").ko).toBe(1);
  expect(next.party).toEqual(game.party);
});
test("미리보기는 전적과 파티를 변경하지 않는다", () => {
  const { game } = fixture();
  const party = structuredClone(game.party);
  game.command("preview");
  game.command("preview");
  expect(game.scenes.map((s) => s.kind)).toEqual(["catch", "evolve"]);
  expect(game.party).toEqual(party);
  expect(game.progress).toEqual({});
});
test("한 전투에서 포획 후 여러 진화를 순서대로 보여준다", () => {
  const queue = prizes([1, 4], [{ number: 2 }, { number: 5, shiny: true }, { number: 25 }], 25, true);
  expect(queue.map((s) => s.number)).toEqual([25, 2, 5]);
  expect(queue[0].shiny && queue[2].shiny).toBeTruthy();
});

const parent = { ...agent, pane: "p1" };
const sub = { ...agent, address: "S", pane: "", space: "" };
const links = [
  { address: "S", parent: "shell" },
  { address: "shell", parent: "A" },
];

test("서브에이전트를 부모 공간에 표시하고 원래 터미널로 이동한다", () => {
  const team = linkAgents([sub, parent], links);
  expect(team.map((a) => a.address)).toEqual(["A", "S"]);
  expect(team[1].space).toBe("one");
  expect(team[1].parent).toBe("A");
  expect(focusTarget(team[0])).toEqual({ command: "pane.focus", args: { pane: "p1" } });
  expect(focusTarget(team[1])).toEqual({ command: "agent.focus", args: { terminal: "S" } });
  const { game } = fixture();
  game.sync(team);
  expect(game.fighters(team).length).toBe(2);
  game.sync([team[0], { ...team[1], status: "done" }]);
  expect(game.party.wins).toBe(0);
  game.sync(team.map((a) => ({ ...a, status: "done" })));
  expect(game.party.wins).toBe(1);
  expect(game.battle("one").celebration.step).toBe("jump");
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
  expect(game.fighters(team).map((a) => a.slot)).toEqual([0, 1]);
  game.battle("one").number = "25";
  game.battle("one").hp = 1;
  game.turn(team);
  expect(game.slotFor(parent)).toBe(0);
  game.turn(team);
  expect(game.slotFor(parent)).toBe(1);
  expect(game.slotFor(idle)).toBe(1);
  expect(game.battle("one").celebration).toBeUndefined();
  game.switchLead(game.fighters(team)[0]);
  expect(game.slotFor(parent)).toBe(2);
  expect(game.slotFor(idle)).toBe(1);
  expect(new Game(storage).slotFor(parent)).toBe(2);
  game.switchLead(parent);
  expect(game.slotFor(parent)).toBe(0);
});

test("파티 한 마리일 때 에이전트별 체력과 기술 게이지가 분리된다", () => {
  const { game } = fixture();
  const team = linkAgents([parent, sub], links);
  game.sync(team);
  game.turn(team);
  game.turn(team);
  expect(game.battle("one").charge).toEqual({ A: 1, S: 1 });
  game.switchLead(parent);
  expect(game.party.members.length).toBe(1);
  expect(game.slotFor(parent)).toBe(0);
});

test("풀숲 연출은 교체와 전투를 방해하지 않는다", () => {
  const { game } = fixture();
  const a = game.battle("one");
  a.number = "25";
  game.announce(a);
  const old = animation(a);
  game.announce(a);
  old.step();
  expect(a.rustle.frame).toBe(0);
  expect(hidden(a)).toBeTruthy();
  for (let i = 0; i < 4; i++) animation(a).step();
  expect(hidden(a)).toBeFalsy();
  while (a.rustle) animation(a).step();
  game.announce(a);
  game.turn([agent]);
  expect(a.rustle).toBeUndefined();
  a.number = "151";
  game.announce(a);
  expect(hidden(a)).toBeFalsy();
  expect(game.scenes.at(-1).kind).toBe("arrival");
});
