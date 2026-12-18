import { div, image } from "gpui-kit";
import { MOD } from "./data.js";
import type { DexId } from "./types.js";

// Clip the current frame from one texture. Existing combat phases drive playback.
const frames = { charge: 0, hit: 1, flight: 1, impact: 2, ouch: 3 };
export function battlePose(
  number: DexId,
  shiny: boolean | undefined,
  wild: boolean,
  action: keyof typeof frames | null,
  size: number,
  resting: string,
) {
  const frame = action === null ? undefined : frames[action];
  if (frame === undefined) return image(`mods/${MOD}/${resting}`).w(size).h(size);
  const row = (shiny ? 2 : 0) + (wild ? 1 : 0);
  return div()
    .relative()
    .w(size)
    .h(size)
    .overflow_hidden()
    .child(
      div()
        .absolute()
        .left(-frame * size)
        .top(-row * size)
        .w(size * 4)
        .h(size * 4)
        .child(
          image(`mods/${MOD}/custom/battle/${number}.png`)
            .w(size * 4)
            .h(size * 4),
        ),
    );
}
