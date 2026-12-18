import type { Battle, Monster, Skill } from "./types.js";
// Only the Pokémon skin gets signature moves. Other skins keep their normal attacks.
export const SKILLS: Record<string, Skill> = {
  파이리: { name: "화염방사", icon: "flame", power: 2, hint: "피해 2배" },
  이상해씨: { name: "기가드레인", icon: "leaf", power: 1.4, hint: "준 피해만큼 HP 회복" },
  꼬부기: { name: "물대포", icon: "water", power: 1.5, hint: "다음 반격 피해 절반" },
  피카츄: { name: "10만볼트", icon: "bolt", power: 1.8, hint: "반드시 급소에 명중" },
  푸린: { name: "노래하기", icon: "note", power: 1, hint: "다음 반격 무효" },
  알통몬: { name: "연속펀치", icon: "punch", power: 1, hint: "2~3회 연속 공격" },
};

export function strike(
  b: Battle,
  address: string,
  skill: Skill | null,
  base: number,
  critical: boolean,
  hits: number,
  factor = 1,
) {
  const combo = skill?.icon === "punch" ? hits : 1;
  const multiplier = skill ? skill.power * combo : critical ? 1.8 : 1;
  const damage = Math.min(b.hp, factor * Math.max(2, (base * multiplier) / (1 + (b.lv - 1) * 0.12)));
  b.hp -= damage;
  if (!skill) return null;
  const amount = Math.ceil(damage);
  const result = b.hp === 0 ? "KO!" : skill.hint;
  if (skill.icon === "leaf") {
    const hp = b.php[address] ?? 100;
    const heal = Math.min(100 - hp, amount);
    b.php[address] = hp + heal;
    return `피해 ${amount} · HP +${heal}`;
  }
  if (skill.icon === "water" || skill.icon === "note") {
    b.counter = Math.min(b.counter ?? 1, skill.icon === "note" ? 0 : 0.5);
  }
  if (combo > 1) return `${combo}회 연속 명중! · 피해 ${amount}`;
  return `피해 ${amount} · ${result}`;
}

export function signatureFor(mon: Monster): Skill {
  const name = mon.name.replace(/^★ /, "");
  if (SKILLS[name]) return SKILLS[name];
  const byType: Record<number, string> = {
    2: "파이리",
    3: "꼬부기",
    4: "이상해씨",
    5: "피카츄",
    7: "알통몬",
  };
  const template = byType[mon.type];
  if (template) return SKILLS[template];
  return { name: mon.moves[1] ?? mon.moves[0], icon: "burst", power: 2, hint: "피해 2배" };
}
