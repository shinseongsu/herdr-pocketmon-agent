import { h_flex } from "gpui-base";
import { div, image } from "gpui-kit";
import type { AgentInfo } from "herdr";
import { agentName } from "./agents.js";
import { MOD } from "./data.js";
import { isNight } from "./daylight.js";
import type { Game } from "./game.js";
import { CATCH_RATE, EVOLVE_RATE, LIMIT, MIN_WINS } from "./party.js";
import { signatureFor } from "./skills.js";
import type { Agent, Progress, Theme } from "./types.js";
export function header(t: Theme, list: AgentInfo[], progress: Record<string, Progress>) {
  const n = (status: string) => list.filter((a) => a.status === status).length;
  const ko = Object.values(progress).reduce((sum, p) => sum + (p.ko ?? 0), 0);
  const counts = [
    ["blocked", "지시 대기"],
    ["done", "승리"],
    ["working", "전투 중"],
    ["idle", "휴식 중"],
  ]
    .filter(([k]) => n(k) > 0)
    .map(([k, label]) =>
      h_flex()
        .id(`count-${k}`)
        .gap(3)
        .items_center()
        .tooltip(label)
        .child(div().size(7).rounded_full().bg(t[k]))
        .child(
          div()
            .text_size(11)
            .text_color(t.muted)
            .child(String(n(k))),
        ),
    );
  return h_flex()
    .flex_none()
    .h(24)
    .px(8)
    .gap(8)
    .items_center()
    .justify_between()
    .border_b(1)
    .border_color(t.border)
    .child(
      h_flex()
        .gap(6)
        .items_center()
        .child(
          div()
            .text_size(11)
            .font_semibold()
            .text_color(t.foreground)
            .child(isNight() ? "☾ CODEMON" : "☀ CODEMON"),
        )
        .child(div().text_size(10).text_color(t.dim).child(`KO ${ko}`)),
    )
    .child(h_flex().flex_none().gap(7).items_center().children(counts));
}

export function roster(t: Theme, game: Game, agent?: Agent) {
  const { wins, notice } = game.party;
  const starter = agent ? game.partners.get(agent) : undefined;
  const members = starter ? [starter, ...game.party.members.slice(1)] : game.party.members;
  const hint =
    members.length === LIMIT
      ? "파티 가득 참"
      : wins < MIN_WINS
        ? `포획 판정까지 ${MIN_WINS - wins}승`
        : `포획 ${Number((CATCH_RATE * 100).toPrecision(6))}%`;
  const row = h_flex()
    .flex_none()
    .h(32)
    .px(7)
    .gap(3)
    .items_center()
    .bg(t.raised)
    .child(div().text_size(10).text_color(t.muted).child(`${members.length}/${LIMIT}`));
  for (const [i, m] of members.entries()) {
    const mon = game.mon(agent ? { ...agent, slot: i } : { slot: i });
    row.child(
      div()
        .id(`party-${i}`)
        .flex_none()
        .tooltip(`${mon.name} · ${m.wins}승 · ${signatureFor(mon).name}`)
        .child(image(`mods/${MOD}/${mon.image}`).w(21).h(21)),
    );
  }
  return row.child(
    div()
      .id("party-info")
      .flex_1()
      .min_w(0)
      .truncate()
      .text_size(10)
      .text_color(t.foreground)
      .tooltip(
        `누적 ${wins}승 · ${hint} · 진화 가능 시 단계별 ${MIN_WINS}승부터 매 승리 ${EVOLVE_RATE * 100}% ${notice}`,
      )
      .child(
        starter && agent
          ? `${agentName(agent)} · ${game.mon({ ...agent, slot: 0 }).name} · ${hint}`
          : notice || (members.length === 1 ? `${game.mon({ slot: 0 }).name} · ` : "") + hint,
      ),
  );
}
