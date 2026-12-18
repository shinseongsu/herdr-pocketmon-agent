import { div, image } from "gpui-kit";
import { MOD } from "./data.js";
export const WINDUP = 150,
  FLIGHT = 260,
  IMPACT = 250;
export const moving = (
  id: string,
  x: number,
  y: number,
  duration: number,
  delay = 0,
  easing: import("gpui-shell").MotionEasing = "ease-out",
) => {
  const policy = { duration, delay, easing };
  return div().id(id).absolute().left(x).top(y).transition("left", policy).transition("top", policy);
};
export const MON = 32,
  FOE = 48,
  SLOT = 40,
  ROW = 46,
  PARTY_TOP = 62;

export const art = (name: string) => image(`mods/${MOD}/sprites/${name}.svg`);
