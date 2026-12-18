import type { Species } from "./types.js";

// Type IDs in the source atlas. Rows list weaknesses, resistances and immunities
// of each attack against defenders, using the generation II–V chart.
const chart: Record<number, [number[], number[], number[]?]> = {
  1: [[], [13, 17], [14]],
  2: [
    [4, 6, 12, 17],
    [2, 3, 13, 15],
  ],
  3: [
    [2, 9, 13],
    [3, 4, 15],
  ],
  4: [
    [3, 9, 13],
    [2, 4, 8, 10, 12, 15, 17],
  ],
  5: [[3, 10], [4, 5, 15], [9]],
  6: [
    [4, 9, 10, 15],
    [2, 3, 6, 17],
  ],
  7: [[1, 6, 13, 16, 17], [8, 10, 11, 12], [14]],
  8: [[4], [8, 9, 13, 14], [17]],
  9: [[2, 5, 8, 13, 17], [4, 12], [10]],
  10: [
    [4, 7, 12],
    [5, 13, 17],
  ],
  11: [[7, 8], [11, 17], [16]],
  12: [
    [4, 11, 16],
    [2, 7, 8, 10, 14, 17],
  ],
  13: [
    [2, 6, 10, 12],
    [7, 9, 17],
  ],
  14: [[11, 14], [16, 17], [1]],
  15: [[15], [17]],
  16: [
    [11, 14],
    [7, 16, 17],
  ],
  17: [
    [6, 13],
    [2, 3, 5, 17],
  ],
};
export function effectiveness(type: number, target: Pick<Species, "type" | "secondary">) {
  const [strong, weak, immune] = chart[type];
  function against(id: number) {
    if (immune?.includes(id)) return 0;
    return strong.includes(id) ? 2 : weak.includes(id) ? 0.5 : 1;
  }
  return against(target.type) * against(target.secondary ?? 0);
}
export function impactText(rate: number) {
  if (!rate) return "효과가 없다! ×0";
  if (rate === 1) return "";
  return rate > 1 ? `효과가 굉장했다! ×${rate}` : `효과가 별로다… ×${rate}`;
}
