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
  for (let i = 0; i < 3; i++) game.turn([agent]);
  assert(b.enemy && b.php["one-0"] < 100);
  game.turn([agent]);
  assert(!b.enemy && b.skill.name);
  assert.equal(b.charge["one-0"], 0);
});
test("한 상대의 KO는 한 번만 저장되고 재시작 후에도 남는다", () => {
  const { game, storage } = fixture();
  game.sync([agent]);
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
