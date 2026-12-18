import type { Battle } from "./types.js";
export const WALK_TIME = 610;
export const WINDUP = 150,
  FLIGHT = 260,
  IMPACT = 250;
const attacks = { hit: WINDUP, charge: WINDUP, flight: FLIGHT, impact: IMPACT };
const nextPhase = { hit: null, charge: "flight", flight: "impact", impact: null } as const;
const walks = { jump: 180, land: 150, out: WALK_TIME, back: WALK_TIME };
const nextStep = { jump: "land", land: "out", out: "back", back: null } as const;
const grass = [125, 110, 110, 115, 170, 185];
export const hidden = (b: Battle) => (b.rustle?.frame ?? Infinity) < 4;

export function stopMotion(b: Battle) {
  b.fx = null;
  b.rustle = undefined;
  b.celebration = undefined;
}

// Identity protects a new opponent from the previous encounter's pending step.
export function animation(b: Battle) {
  const phase = b.fx;
  if (phase)
    return {
      key: phase,
      delay: attacks[phase],
      step: () => {
        if (b.fx === phase) b.fx = nextPhase[phase];
      },
    };
  const bush = b.rustle;
  if (bush)
    return {
      key: bush,
      delay: grass[bush.frame],
      step: () => {
        if (b.rustle === bush && ++bush.frame >= grass.length) b.rustle = undefined;
      },
    };
  const walk = b.celebration;
  if (walk)
    return {
      key: walk,
      delay: walks[walk.step],
      step: () => {
        if (b.celebration !== walk) return;
        const step = nextStep[walk.step];
        if (step) walk.step = step;
        else b.celebration = undefined;
      },
    };
}
