import assert from "node:assert/strict";
import test from "node:test";
import { TeamCache } from "../dist/codemon/agents.js";
import { animation, stopMotion } from "../dist/codemon/animation.js";
import { Timeline } from "../dist/codemon/timeline.js";
import { inViewport } from "../dist/codemon/viewport.js";

test("동시에 예약된 연출은 가장 가까운 타이머 하나만 유지한다", () => {
  let now = 0;
  const pending = new Set(),
    events = [];
  const cx = {
    timer: {
      after: (ms, run) => {
        const job = { ms, run };
        pending.add(job);
        return { cancel: () => pending.delete(job) };
      },
    },
  };
  const clock = new Timeline(() => now);
  const tick = () => {
    assert.equal(pending.size, 1);
    const [job] = pending;
    pending.delete(job);
    now += job.ms;
    job.run(cx);
  };
  clock.after(cx, "turn", 2400, () => events.push(now));
  for (let i = 0; i < 8; i++) clock.after(cx, i, 150, () => events.push(now));
  clock.after(cx, "turn", 5, () => assert.fail());
  clock.cancel(cx, 0);
  tick();
  assert.deepEqual(events, Array(7).fill(150));
  tick();
  assert.equal(events.at(-1), 2400);
  assert.equal(pending.size, 0);
});

test("화면 밖과 비활성 상태에서는 전투 결과를 남기고 동작만 멈춘다", () => {
  const b = { fx: "charge", celebration: { step: "jump" }, hp: 35 };
  for (const phase of ["flight", "impact", null]) {
    animation(b).step();
    assert.equal(b.fx, phase);
  }
  assert.equal(animation(b).delay, 180);
  stopMotion(b);
  assert.equal(animation(b), undefined);
  assert.equal(b.hp, 35);
  assert(!inViewport(6, 166, 172, 500));
  assert(inViewport(6, 166, 171, 500));
  assert(!inViewport(672, 166, 172, 500));
});
test("에이전트 상태와 부모 관계가 바뀔 때만 캐시를 갱신한다", () => {
  const cache = new TeamCache();
  const a = { address: "a", space: "team", app: "codex", status: "working" },
    b = { address: "b", space: "other" };
  const first = cache.read([a, b], []);
  assert.equal(first, cache.read([{ ...a }, b], []));
  const linked = cache.read([a, b], [{ address: "b", parent: "a" }]);
  assert.equal(linked[1].space, "team");
  assert.notEqual(first, linked);
  assert.equal(cache.read([{ ...a, status: "done" }, b], [])[0].status, "done");
});
