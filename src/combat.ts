import { josa, pick } from "./data.js";
import type { Game } from "./game.js";
import { signatureFor, strike } from "./skills.js";
import type { Battle, Fighter, Foe } from "./types.js";

const rand = (n: number) => Math.floor(Math.random() * n);
export function counterattack(b: Battle, working: Fighter[], foe: Foe, game: Game) {
  const target = pick(working, rand(working.length));
  const mon = game.mon(target).name;
  const counter = b.counter ?? 1;
  b.counter = 1;
  if (counter === 0) {
    b.fx = null;
    b.log = [`${josa(foe.name, "은", "는")} 쿨쿨 자고 있다…`, "노래하기로 반격을 막았다!"];
    return;
  }
  const hp = Math.max(1, (b.php[target.address] ?? 100) - Math.ceil((8 + rand(15)) * counter));
  b.beforeCounter = b.php[target.address] ?? 100;
  b.php[target.address] = hp;
  b.enemy = true;
  b.skill = { icon: foe.type === 2 ? "flame" : `cast-${foe.type}` };
  b.fx = "charge";
  b.who = target.address;
  b.log = [
    `${foe.name}의 ${pick(foe.moves, rand(foe.moves.length))}!`,
    counter < 1
      ? "물대포로 반격 피해가 절반이 됐다!"
      : hp <= 20
        ? `${josa(mon, "은", "는")} 간신히 버텼다!`
        : `${josa(mon, "이", "가")} 휘청였다.`,
  ];
}

export function attack(b: Battle, working: Fighter[], foe: Foe, game: Game) {
  const attacker = pick(working, b.attacks++);
  const mon = game.mon(attacker);
  const signature = signatureFor(mon);
  const count = (b.charge[attacker.address] ?? 0) + 1;
  b.charge[attacker.address] = count % 3;
  const skill = count === 3 ? signature : null;
  b.enemy = false;
  b.skill = skill;
  const crit = Math.random() < 0.15;
  b.beforeHit = b.hp;
  const detail = strike(b, attacker.address, skill, 7 + rand(10), crit, 2 + rand(2));
  b.fx = skill ? "charge" : "hit";
  b.who = attacker.address;
  b.log = skill
    ? [`★ ${mon.name}의 ${skill.name}!`, detail ?? ""]
    : [
        `${mon.name}의 ${pick(mon.moves, rand(mon.moves.length))}!`,
        crit
          ? "급소에 꽂혔다!"
          : pick(["제대로 들어갔다!", "조금 긁혔다.", "손맛이 좋다!", "상대가 움찔했다."], rand(4)),
      ];
  if (b.hp <= 0) {
    b.log[1] = `${josa(foe.name, "이", "가")} 나가떨어졌다!`;
  }
}
