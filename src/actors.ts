import { div, image } from "gpui-kit";
import { run } from "herdr";
import { agentKey, focusTarget } from "./agents.js";
import { WALK_TIME } from "./celebration.js";
import { FOES, MOD, MONSTERS, STATUS_TEXT } from "./data.js";
import type { Game } from "./game.js";
import { art, FOE, MON, moving } from "./motion.js";
import { battlePose } from "./poses.js";
import { signatureFor } from "./skills.js";
import type { Battle, Fighter } from "./types.js";

const labelOf = (a: Fighter) => a.pane_name || a.program?.name || a.title || "Agent";
const hpColor = (hp: number) => (hp > 50 ? "#30a46c" : hp > 20 ? "#e2a336" : "#e5484d");

export function bar(id: string, width: number, height: number, hp: number) {
  return div()
    .w(width)
    .h(height)
    .rounded(height / 2)
    .bg("#2a243340")
    .overflow_hidden()
    .child(
      div()
        .id(id)
        .h(height)
        .w(Math.round((width * hp) / 100))
        .bg(hpColor(hp))
        .transition("width", { duration: 280, easing: "ease-out" }),
    );
}

export function critter(game: Game, a: Fighter, b: Battle, left: number, top: number, distance: number) {
  const x = 0,
    y = 0;
  const mon = game.mon(a);
  const targeted = b.enemy && b.who === a.address;
  const hp =
    targeted && (b.fx === "charge" || b.fx === "flight")
      ? b.beforeCounter
      : Math.round(b.php[a.address] ?? 100);
  const signature = signatureFor(mon);
  const charge = b.charge[a.address] ?? 0;
  const acting = targeted ? (b.fx === "impact" ? "ouch" : null) : b.who === a.address ? b.fx : null;
  const step =
    (b.celebration?.demo || b.participants.has(agentKey(a))) && !b.fx && a.status !== "blocked"
      ? b.celebration?.step
      : undefined;
  const sleeping = a.status === "idle" && !step;
  const own = sleeping ? (mon.sleep ?? mon.image) : mon.image;
  const member = game.party.members[a.slot];
  const pose =
    a.status === "working" && (member.shiny || mon.image === MONSTERS[member.number].image) ? acting : null;
  let pic = battlePose(member.number, member.shiny, false, pose, MON, own);
  const walking = step === "out" || step === "back";
  if (walking && (member.shiny || mon.image === MONSTERS[member.number].image)) {
    pic = image(`mods/${MOD}/custom/walk/${member.number}${member.shiny ? "-shiny" : ""}-${step}.gif`)
      .w(MON)
      .h(MON);
  }
  if (sleeping) pic = pic.opacity(0.9);
  const dx =
    acting === "charge" ? -5 : acting === "flight" ? 16 : acting === "hit" ? 12 : acting === "ouch" ? -8 : 0;
  if (acting === "ouch") pic = pic.opacity(0.5);
  const dy =
    step === "jump"
      ? -10
      : acting === "ouch"
        ? -10
        : acting === "flight"
          ? -10
          : acting === "hit"
            ? -4
            : acting === "impact"
              ? -3
              : 0;
  const out = [
    div()
      .absolute()
      .left(x + 2)
      .top(y + MON - 5)
      .w(MON - 4)
      .h(7)
      .rounded_full()
      .bg("#2a243330"),
    moving(`mon-${a.address}`, x + dx, y + dy, acting ? 135 : 190)
      .w(MON)
      .h(MON)
      .cursor_pointer()
      .tooltip(
        `${a.parent || !a.pane ? "서브 · " : ""}${labelOf(a)} · ${a.address} · ${mon.name} · ${STATUS_TEXT[a.status] ?? a.status} · HP ${hp} · 우클릭 교대` +
          (signature ? ` · ${signature.name} (${charge}/3) · ${signature.hint}` : ""),
      )
      .on_click((_e, cx) => {
        cx.stop_propagation();
        const { command, args } = focusTarget(a);
        run(command, args);
      })
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        game.switchLead(a);
        cx.notify();
      })
      .child(pic),
    div()
      .absolute()
      .left(x + 3)
      .top(y + MON + 4)
      .child(bar(`php-${a.address}`, MON - 6, 3, hp)),
  ];
  if (game.party.members[a.slot].shiny)
    out.push(
      div()
        .absolute()
        .left(x)
        .top(y - 5)
        .child(art("fx-star").w(12).h(12)),
    );
  if (a.parent || !a.pane) {
    out.push(
      div()
        .absolute()
        .left(-4)
        .top(-8)
        .rounded(3)
        .bg("#363053")
        .px(2)
        .text_color("#fff5b8")
        .text_size(10)
        .child("↳"),
    );
  }
  if (signature && a.status === "working") {
    for (let i = 0; i < 3; i++) {
      out.push(
        div()
          .absolute()
          .left(x + 3 + i * 9)
          .top(y + MON + 8)
          .w(8)
          .h(2)
          .bg(i < charge ? "#3356bc" : "#2a243330"),
      );
    }
  }
  if (a.status === "blocked") {
    out.push(
      div()
        .absolute()
        .left(x + MON - 8)
        .top(y - 14)
        .child(art("fx-bang").w(10).h(20)),
    );
  } else if (a.status === "done" || step) {
    out.push(
      div()
        .absolute()
        .left(x + MON - 10)
        .top(y - 8)
        .child(art("fx-star").w(14).h(14)),
    );
  } else if (sleeping) {
    out.push(
      div()
        .absolute()
        .left(x + MON - 8)
        .top(y - 4)
        .w(10)
        .h(10)
        .child(art("fx-zed").w(10).h(10)),
    );
  }
  return moving(
    `partner-${a.address}`,
    left + (step === "out" ? distance : 0),
    top,
    walking ? WALK_TIME : 150,
    0,
    "linear",
  )
    .w(MON)
    .h(MON)
    .children(out);
}

export function creature(game: Game, id: string, number: string, b: Battle, x: number, down: boolean) {
  const hit = !b.enemy && b.fx === "impact";
  const foe = game.foe(b);
  const action = b.enemy ? b.fx : hit || b.fx === "hit" ? "ouch" : null;
  const pose = b.shiny || foe.image === FOES[number].image ? action : null;
  const rush = b.enemy && b.fx === "flight";
  const dx = hit ? 10 : b.fx === "hit" ? 5 : rush ? -24 : b.enemy && b.fx === "charge" ? 7 : 0;
  const out = [
    div()
      .absolute()
      .left(x - 8)
      .top(46)
      .w(FOE + 16)
      .h(12)
      .rounded_full()
      .bg("#2a243326"),
    moving(`foe-${id}`, x + dx, down ? 14 : rush ? 17 : hit ? 0 : 4, hit ? 95 : 155)
      .w(FOE)
      .h(FOE)
      .opacity(down ? 0.28 : hit ? 0.65 : 1)
      .transition("opacity", 150)
      .child(battlePose(number, b.shiny, true, pose, FOE, foe.image)),
  ];
  if (b.shiny)
    out.push(
      div()
        .absolute()
        .left(x - 4)
        .top(3)
        .child(art("fx-star").w(15).h(15)),
    );
  if (b.fx === "hit" && !down)
    out.push(
      div()
        .absolute()
        .left(x - 6)
        .top(18)
        .child(art("fx-spark").w(21).h(21)),
    );
  return out;
}
