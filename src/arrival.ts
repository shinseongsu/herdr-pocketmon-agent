import { div, image } from "gpui-kit";
import { MOD } from "./data.js";
import { rarity, rarityLabel } from "./encounters.js";
import type { Foe, Stage } from "./types.js";

export function arrival({ sprite, root, stars, asset, w, f, scene }: Stage, foe: Foe) {
  const kind = rarityLabel[rarity(scene.number)];
  const myth = kind === "환상";
  const center = w / 2;
  root.child(
    div()
      .absolute()
      .top(0)
      .left(0)
      .w(w)
      .h(106)
      .bg(myth ? "#50105c99" : "#33203bb0"),
  );
  sprite("rays", asset("rays.svg"), center, 53, [24, 80, 172, 145, 165][f], 0.83, 295);
  sprite("ring", asset("pulse.svg"), center, 53, f === 2 ? 134 : 78, f === 2 ? 0.91 : 0.44, 270);
  sprite("aura", asset("halo.svg"), center, 53, f >= 2 ? 126 : 48, 0.92, 230);
  sprite(
    "guest",
    image(`mods/${MOD}/${foe.image}`),
    center,
    f === 0 ? 9 : 51,
    [12, 39, 78, 64, 68][f],
    f === 0 ? 0 : 1,
    265,
  );
  stars(center, 56, f < 2 ? 0 : f === 2 ? 1 : 2, 56);
  const color = myth ? "#ffb9ff" : "#ffe077";
  for (const side of [-1, 1])
    for (let j = 0; j < 3; j++)
      root.child(
        div()
          .absolute()
          .left(center + side * (54 + j * 13) - 4)
          .top(44 + (j % 2) * 15)
          .w(8)
          .h(3)
          .bg(color),
      );
  return f < 2 ? `✦ ${kind}의 기운이 느껴진다…` : `✦ ${kind}의 포켓몬 · ${foe.name} 등장!`;
}
