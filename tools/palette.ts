// Keep the same species colors in still poses and battle sheets.
export function shinyPalette(number: string | number) {
  const hue = [155, 175, 45, 32, 140][Number(number) % 5];
  return [
    "-modulate",
    `106,118,${hue}`,
    "-channel",
    "RGB",
    "-fill",
    "#ffcf62",
    "-colorize",
    "8%",
    "+channel",
  ];
}
