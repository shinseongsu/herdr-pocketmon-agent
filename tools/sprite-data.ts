export interface Sprite { pal: Record<string, string>; rows: string[]; swap?: Record<string, string> }
const INK = "#2a2433";
// The agents' side: six original critters.
export const MONSTERS: Record<string, Sprite> = {
  // An ember puff with a flame tuft.
  modak: {
    pal: { o: INK, l: "#ffe07a", a: "#f28a3c", b: "#c9622a", c: "#ffd36b", d: "#ff6a3c", k: "#ffb199", m: INK, w: "#ffffff" },
    rows: [
      ".......c", "......cc", ".....cdd", "....ocdd", "...ooaaa", "..oaaaaa", ".oaaaaaa", ".oaaaaaa",
      "oaaawEaa", "oaaaweaa", "oakkaaaa", "oaaaaaam", ".oaaaaaa", ".obaaaaa", "..obbbbb", "...ooooo",
    ],
  },
  // A mossy boulder with a sprout.
  ikki: {
    pal: { o: INK, l: "#b7e08a", a: "#a7b0ab", b: "#7c8783", c: "#6fbf5b", d: "#4c9a45", k: "#d8b9b0", m: INK, w: "#ffffff" },
    rows: [
      "....cc.o", ".....cco", "......do", "..cccccd", ".occdccc", "occcccdc", "oaccaacc", "oaaaaaaa",
      "oaaawEaa", "oaaaweaa", "oakkaaaa", "oaaaaaam", "oaaaaaaa", "obaaaaab", "obbbbbbb", ".ooooooo",
    ],
  },
  // A water drop with fins.
  bangul: {
    pal: { o: INK, l: "#d6efff", a: "#5aa9f0", b: "#3478c8", c: "#c6e6ff", d: "#8fd0ff", k: "#b9c8ff", m: INK, w: "#ffffff" },
    rows: [
      ".......o", "......oa", "......oa", ".....oca", "....occa", "...ocaaa", "..ocaaaa", ".oaaaaaa",
      "ooaawEaa", "odoaweaa", "oddkkaaa", ".ooaaaam", "..oaaaaa", "..obaaaa", "...obbbb", "....oooo",
    ],
  },
  // A crystal with spark antennae.
  jjirit: {
    pal: { o: INK, l: "#ffe98a", a: "#a78bfa", b: "#7556d6", c: "#ffe45c", d: "#e3d6ff", k: "#f0a8ff", m: INK, w: "#ffffff" },
    rows: [
      "..c.....", "...c....", "..c....o", "...c..od", "....oodd", "...oddaa", "..odaaaa", ".odaaaaa",
      "odaawEaa", "oaaaweaa", "oakkaaaa", ".oaaaaam", "..oaaaab", "...oaabb", "....obbb", ".....ooo",
    ],
  },
  // A cloud puff.
  mongsil: {
    pal: { o: INK, l: "#ffd9e2", a: "#f6f8ff", b: "#b9c6e8", c: "#dfe7ff", d: "#ffd36b", k: "#ffb8c8", m: INK, w: "#ffffff" },
    rows: [
      "........", "...oo...", "..oaao.o", ".oaaaaoa", ".oaaaaaa", "ooaaaaaa", "oaaaaaaa", "oaaaaaaa",
      "oaaaoEaa", "oaaaoeaa", "oakkaaaa", ".oaaaaam", "ooaaaaaa", "obaabaaa", ".obbobbb", "..oo.ooo",
    ],
  },
  // A tin-can bot.
  kkang: {
    pal: { o: INK, l: "#eefaf7", a: "#8fd3c8", b: "#5ba89c", c: "#ffe45c", d: "#e9f7f4", k: "#f2a7a0", m: INK, w: "#ffffff" },
    rows: [
      ".......c", ".......o", ".......o", "..oooooo", ".oaaaaaa", ".oaddddd", "ooaddddd", "coadoEdd",
      "ooadoedd", ".oaddddd", ".oadddmm", ".oaaaaaa", ".obaaaaa", ".ooooooo", "..ob..ob", "..oo..oo",
    ],
  },
};

// The other side: one original creature per language (none is a language's logo or mascot).
export const FOES: Record<string, Sprite> = {
  // A mug golem with steam.
  java: {
    pal: { o: INK, l: "#8a5a3a", a: "#f1e6d2", b: "#c9b89a", c: "#7a4b2a", d: "#e0533d", s: "#d9dde6", m: INK, w: "#ffffff" },
    rows: [
      "...s....", "....s...", "...s....", "........", ".ooooooo", "oacccccc", "oaaccccc", "oaaaaaaa",
      "oaaaoEaa", "oaaaoeaa", "oaaaaaaa", "odddddmm", "oaaaaaaa", ".obaaaaa", ".obbbbbb", "..oooooo",
    ],
  },
  // A two-tone kite.
  kotlin: {
    pal: { o: INK, l: "#e9dcff", a: "#8f5cf7", b: "#6a3fd0", c: "#ff8a3d", d: "#c2a4ff", m: INK, w: "#ffffff" },
    swap: { a: "c", b: "#d9652a", d: "#ffc59c" },
    rows: [
      ".......o", "......od", ".....oda", "....odaa", "...odaaa", "..odaaaa", ".oaaawEa", "oaaaaaea",
      ".oaaaaaa", "..oaaaam", "...obaaa", "....obaa", ".....oba", "......ob", ".......o", "......oo",
    ],
  },
  // A gust wisp with speed streaks.
  go: {
    pal: { o: INK, l: "#e0faff", a: "#59d0e8", b: "#2ea3c4", c: "#d6f7ff", d: "#ffffff", m: INK, w: "#ffffff" },
    rows: [
      "........", ".....ooo", "...oocca", "..occaaa", ".ocaaaaa", ".oaaaaaa", "oaaawEaa", "oaaaweaa",
      "oaaaaaaa", "oaaaaaam", "oaaaaaaa", "obaaaaaa", "obaabaab", "obaobaob", "oboobooo", ".o..o...",
    ],
  },
  // A coiled snake.
  python: {
    pal: { o: INK, l: "#f2d64b", a: "#63b34a", b: "#3f8a3a", c: "#f2d64b", d: "#e0533d", m: INK, w: "#ffffff" },
    rows: [
      "........", "....oooo", "...oaaaa", "...oawEa", "...oaaea", "...oaaaa", "....oood", "..ooooao",
      ".oaaaaaa", "occccccc", "oaaaaaaa", ".ooooooo", "oaaaaaaa", "occccccc", "obbbbbbb", ".ooooooo",
    ],
  },
  // A square knight with a visor.
  typescript: {
    pal: { o: INK, l: "#dbe9ff", a: "#3b82e6", b: "#2459b0", c: "#dbe9ff", d: "#ffd36b", m: INK, w: "#ffffff" },
    rows: [
      ".......d", "......dd", ".ooooooo", "oaaaaaaa", "oacccccc", "oacEoccE", "oaceocce", "oacccccc",
      "oaaaaaaa", "oaabaaba", "oaabaaba", "oaaaaaaa", "obaaaaaa", "obbbbbbb", ".oooo.oo", ".obbo.ob",
    ].map((r, i) => (i === 5 ? "oaccwEcc" : i === 6 ? "oaccwecc" : r)),
  },
  // A square imp with horns.
  javascript: {
    pal: { o: INK, l: "#fff8c4", a: "#f5d83a", b: "#c9a81c", c: "#fff6b8", d: "#e0533d", m: INK, w: "#ffffff" },
    rows: [
      "o.......", "oo......", "odo.....", "odoooooo", "ooaaaaaa", "oaaaaaaa", "oacaaaaa", "oaaaoEaa",
      "oaaaoeaa", "oaaaaaaa", "oaammmmm", "oaamwmwm", "oaaaaaaa", "obbbbbbb", ".ooooooo", "..ob..ob",
    ],
  },
  // A rusty cog.
  rust: {
    pal: { o: INK, l: "#f3c08e", a: "#d9773a", b: "#a8511f", c: "#f0b27a", d: "#5a4a42", m: INK, w: "#ffffff" },
    rows: [
      "......oo", "..oo.oaa", ".oaaooaa", ".oaaaaaa", "..oaaccc", ".ooaccaa", "oaaacaaa", "oaaaaoEa",
      "oaaaaoea", "oaaaaaaa", ".ooaaaam", "..oabaaa", ".oaabbbb", ".oaaooaa", "..oo.oaa", "......oo",
    ],
  },
  // A cut gem.
  ruby: {
    pal: { o: INK, l: "#ffc2cc", a: "#e0364f", b: "#a81d38", c: "#ff8fa0", d: "#ffd0d8", m: INK, w: "#ffffff" },
    rows: [
      "........", "........", "...ooooo", "..odcccc", ".odccaaa", "odccaaaa", "ooooooaa", "oaaawEaa",
      ".oaaweaa", ".oaaaaaa", "..oaaaam", "..obaaaa", "...obaaa", "....obaa", ".....obb", "......oo",
    ],
  },
  // A dart bird with spread wings.
  swift: {
    pal: { o: INK, l: "#ffe07a", a: "#ff7a3d", b: "#d2541f", c: "#ffc08a", d: "#ffe45c", m: INK, w: "#ffffff" },
    rows: [
      "........", "......oo", ".....oaa", "o...oaaa", "oo..oawE", "oao.oaae", "oaaooaaa", "obaaaaad",
      ".obaaaad", "..obaaaa", "...obaaa", "....oaaa", "....obaa", ".....obb", ".....odo", "....oooo",
    ],
  },
  // A stone slab with a pointer horn.
  c: {
    pal: { o: INK, l: "#ffe07a", a: "#7d8fb3", b: "#566489", c: "#c5d0e8", d: "#ffe45c", m: INK, w: "#ffffff" },
    rows: [
      ".......d", "......dd", "...d.ddd", "....oooo", "...occcc", "..ocaaaa", "..oaaaaa", "..oawEaa",
      "..oaweaa", "..oaaaaa", "..oaaamm", "..oaaaaa", ".ooabaaa", ".obbbbbb", "oobbbbbb", "oooooooo",
    ],
  },
  // A green beetle, for folders with no language Codemon knows.
  bug: {
    pal: { o: INK, l: "#d2f3b4", a: "#7ac74f", b: "#4f9a35", c: "#c9f0a8", d: "#e0533d", m: INK, w: "#ffffff" },
    rows: [
      "..o.....", "...o....", "....o..o", ".....ooa", "....oaaa", "o..oawEa", ".o.oaaea", "..ooaaam",
      ".ooaaaao", "o.oacaao", "..oaaaao", ".ooaaaao", "o.oabaao", "..obbbbo", ".o.obbbo", "o...oooo",
    ],
  },
};

// Small effects.
export const FX: Record<string, Sprite & { w: number }> = {
  spark: { w: 7, pal: { c: "#fff3a0", d: "#ffb02e" }, rows: ["...c...", "c..c..c", ".cdcdc.", "ccdddcc", ".cdcdc.", "c..c..c", "...c..."] },
  bang: { w: 5, pal: { o: INK, w: "#ffffff", r: "#e5484d" }, rows: [".ooo.", "owwwo", "owrwo", "owrwo", "owrwo", "owwwo", "owrwo", "owwwo", ".oow.", "...o."] },
  star: { w: 7, pal: { c: "#ffe45c", d: "#ffb02e" }, rows: ["...c...", "...c...", "cccdccc", ".cdddc.", ".cdcdc.", "cc...cc", "c.....c"] },
  zed: { w: 5, pal: { c: "#cfe0ff" }, rows: ["ccccc", "...c.", "..c..", ".c...", "ccccc"] },
};

