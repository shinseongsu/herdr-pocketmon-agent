import { expect, test } from "vitest";
import { TeamCache } from "../src/agents.ts";
import { animation, stopMotion } from "../src/animation.ts";
import { Timeline } from "../src/timeline.ts";
import { inViewport } from "../src/viewport.ts";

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
    expect(pending.size).toBe(1);
    const [job] = pending;
    pending.delete(job);
    now += job.ms;
    job.run(cx);
  };
  clock.after(cx, "turn", 2400, () => events.push(now));
  for (let i = 0; i < 8; i++) clock.after(cx, i, 150, () => events.push(now));
  clock.after(cx, "turn", 5, () => expect.unreachable());
  clock.cancel(cx, 0);
  tick();
  expect(events).toEqual(Array(7).fill(150));
  tick();
  expect(events.at(-1)).toBe(2400);
  expect(pending.size).toBe(0);
});

test("화면 밖과 비활성 상태에서는 전투 결과를 남기고 동작만 멈춘다", () => {
  const b = { fx: "charge", celebration: { step: "jump" }, hp: 35 };
  for (const phase of ["flight", "impact", null]) {
    animation(b).step();
    expect(b.fx).toBe(phase);
  }
  expect(animation(b).delay).toBe(180);
  stopMotion(b);
  expect(animation(b)).toBeUndefined();
  expect(b.hp).toBe(35);
  expect(inViewport(6, 166, 172, 500)).toBeFalsy();
  expect(inViewport(6, 166, 171, 500)).toBeTruthy();
  expect(inViewport(672, 166, 172, 500)).toBeFalsy();
});
test("에이전트 상태와 부모 관계가 바뀔 때만 캐시를 갱신한다", () => {
  const cache = new TeamCache();
  const a = { address: "a", space: "team", app: "codex", status: "working" },
    b = { address: "b", space: "other" };
  const first = cache.read([a, b], []);
  expect(first).toBe(cache.read([{ ...a }, b], []));
  const linked = cache.read([a, b], [{ address: "b", parent: "a" }]);
  expect(linked[1].space).toBe("team");
  expect(first).not.toBe(linked);
  expect(cache.read([{ ...a, status: "done" }, b], [])[0].status).toBe("done");
});
