import { FLIGHT } from "./animation.js";
import { art, lane, moving } from "./motion.js";
import type { Battle, Fighter, Foe } from "./types.js";
export function effects(foe: Foe, id: string, b: Battle, list: Fighter[], perRow: number, width: number) {
  if (!b.skill || !b.fx || !["charge", "flight", "impact"].includes(b.fx)) return [];
  const slot = list.findIndex((a) => a.address === b.who);
  if (slot < 0) return [];
  const fire = b.skill.icon === "flame";
  const { left, top } = lane(slot, list.length, perRow, width);
  const allyX = left + 16;
  const allyY = top + 14;
  const x = b.enemy ? width - 50 : allyX + 10;
  const y = b.enemy ? 36 : allyY - 5;
  const tx = b.enemy ? allyX : width - 38,
    ty = b.enemy ? allyY : 30;
  const parts = [];
  const impact = b.fx === "impact";
  const count = fire ? Math.min(7, Math.ceil(Math.hypot(tx - x, ty - y) / 32) + 1) : 3;
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / count;
    const size = fire ? Math.round(36 + 24 * t) : 12 + i * 9;
    const k = b.fx === "charge" ? 0 : fire ? t : 0.62 + t * 0.38;
    const px = x + k * (tx - x),
      py = y + k * (ty - y);
    const duration = Math.round(FLIGHT * t);
    const jet = moving(`jet-${id}-${i}`, px - size / 2, py - size / 2, duration, 0, "linear")
      .w(size)
      .h(size)
      .opacity(impact ? 0 : b.fx === "charge" ? (i === 0 ? 1 : 0) : 1)
      .transition("opacity", { duration: impact ? 110 : 45, delay: impact ? Math.round(t * 110) : 0 })
      .child(
        art(b.enemy ? `cast-${foe.type}` : fire ? "fire-jet" : `skill-${b.skill.icon}`)
          .w(size)
          .h(size),
      );
    parts.push(jet);
  }
  const size = fire ? 82 : 48;
  parts.push(
    moving(`impact-${id}`, tx - size / 2, ty + (impact ? 0 : 13) - size / 2, 130)
      .w(size)
      .h(size)
      .opacity(impact ? 1 : 0)
      .transition("opacity", 50)
      .child(
        art(fire ? "fire-impact" : "fx-spark")
          .w(size)
          .h(size),
      ),
  );
  if (fire)
    parts.push(
      moving(`embers-${id}`, tx - 55, ty + (impact ? -47 : -18), 230)
        .w(105)
        .h(105)
        .opacity(impact ? 1 : 0)
        .transition("opacity", 70)
        .child(art("fire-embers").w(105).h(105)),
    );
  if (b.enemy && !fire) {
    // Radial fragments move away from the party slot that was actually hit.
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const radius = impact ? 32 : 4;
      parts.push(
        moving(`shard-${id}-${i}`, tx + radius * Math.cos(angle), ty + radius * Math.sin(angle), 210)
          .w(7)
          .h(5)
          .rounded(2)
          .bg(foe.chip)
          .opacity(impact ? 1 : 0),
      );
    }
  }
  return parts;
}
