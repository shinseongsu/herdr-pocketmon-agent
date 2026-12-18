import type { Color, NativeElement } from "gpui-kit";
import type { AgentInfo } from "herdr";

export type Theme = Record<string, Color>;
export type Agent = AgentInfo & { provider?: "Claude" | "Codex"; parent?: string };
export type Fighter = Agent & { slot: number };
export type DexId = string | number;
export interface Species {
  name: string;
  type: number;
  secondary?: number;
  image: string;
  front: string;
  sleep: string;
  parent: number;
}
export type Monster = Species & { key: string; moves: string[] };
export type Foe = Species & { moves: string[]; tag: string; chip: Color; sky: Color; ground: Color };
export type Overrides<T> = Record<string, Partial<T>>;
export interface Custom {
  monsters?: Overrides<Monster>;
  foes?: Overrides<Foe>;
}
export interface Member {
  number: number;
  wins: number;
  shiny?: boolean;
}
export interface Party {
  wins: number;
  members: Member[];
  notice: string;
}
export interface Skill {
  name: string;
  icon: string;
  power: number;
  hint: string;
}
export type Phase = "charge" | "flight" | "impact" | "hit";
export interface Progress {
  lv: number;
  ko: number;
}
export interface Battle extends Progress {
  participants: Set<string>;
  starters: Set<string>;
  rustle?: { frame: number };
  celebration?: { demo?: boolean; step: "jump" | "land" | "out" | "back" };
  number: string;
  shiny: boolean;
  hp: number;
  turn: number;
  attacks: number;
  charge: Record<string, number>;
  php: Record<string, number>;
  down: boolean;
  fx: Phase | null;
  who: string | null;
  log: string[] | null;
  enemy: boolean;
  skill: Pick<Skill, "icon"> | null;
  counter: number;
  beforeCounter: number;
  beforeHit: number;
}
export type Scene = { number: DexId; shiny?: boolean; demo?: boolean; frame?: number } & (
  | { kind: "arrival" }
  | { kind: "catch" }
  | { kind: "evolve"; from: number }
);
export interface Stage {
  root: NativeElement;
  w: number;
  f: number;
  scene: Scene;
  sprite: (
    id: string,
    el: NativeElement,
    x: number,
    y: number,
    size: number,
    alpha?: number,
    ms?: number,
  ) => void;
  stars: (x: number, y: number, phase: number, r: number) => void;
  asset: (file: string) => NativeElement;
  timing: Record<Scene["kind"], number[]>;
}
