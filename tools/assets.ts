// Run each generator in a fresh process so imports see the newly written dex.
import { execFileSync } from "node:child_process";
import { accessSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = resolve(
  process.argv[2] || fileURLToPath(new URL("../../poketmon-blue/public/game/native/", import.meta.url)),
);
accessSync(join(source, "data.json"));
accessSync(join(source, "monster"));
const steps = [
  ["import-pokemon", source],
  ["battle-frames", join(source, "monster")],
  ["walk", join(source, "monster")],
  ["shiny"],
  ["sprites"],
  ["attacks"],
  ["landscapes"],
  ["scene-art"],
];
for (const [name, ...args] of steps) {
  console.log("Generating", name);
  execFileSync(process.execPath, [fileURLToPath(new URL(`${name}.ts`, import.meta.url)), ...args], {
    stdio: "inherit",
  });
}
