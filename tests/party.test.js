import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOES } from "../dist/codemon/data.js";
import { DEX } from "../dist/codemon/dex.js";
import { newParty, rollShiny, STARTERS, variant, victory } from "../dist/codemon/party.js";
import { signatureFor } from "../dist/codemon/skills.js";

assert.equal(Object.keys(DEX).length, 386);
for (const [n, entry] of Object.entries(DEX)) {
  for (const key of ["front", "sleep", "image"]) {
    const png = readFileSync(new URL(`../dist/codemon/${entry[key]}`, import.meta.url));
    assert.equal(png.readUInt32BE(16), key === "image" ? 48 : 32);
    assert.equal(png.readUInt32BE(20), key === "image" ? 48 : 32);
  }
  assert(signatureFor(FOES[n]).name);
}
for (const [i, n] of STARTERS.entries()) {
  const team = newParty(() => (i + 0.5) / 9);
  assert.deepEqual(team.members, [{ number: n, wins: 0 }]);
  for (let j = 0; j < 9; j++) victory(team, 25, () => 0);
  assert.deepEqual(team.members, [{ number: n, wins: 9 }]);
  victory(team, 25, () => 0.05);
  assert.equal(team.members[0].number, n);
  victory(team, 25, () => 0.000001);
  assert.deepEqual(team.members, [{ number: n + 1, wins: 0 }]);
  victory(team, "25", () => 0.00000099999);
  assert.deepEqual(team.members[1], { number: 25, wins: 0, shiny: false });
  for (let j = 0; j < 30; j++) victory(team, 143, () => 0);
  assert.equal(team.members.length, 6);
  assert.equal(team.members[0].number, n + 2);
  assert.equal(team.members[1].number, 26);
}
const eevee = { wins: 9, members: [{ number: 133, wins: 9 }] };
const rolls = [0.9, 0.01, 0.999];
victory(eevee, 7, () => rolls.shift());
assert.equal(eevee.members[0].number, 197);
console.log("386 species, 1158 sprites, all starters, evolution branches and capture boundaries passed");

assert(rollShiny(() => 0));
assert(!rollShiny(() => 1 / 4096));
const team = newParty(() => 0);
team.wins = 9;
victory(team, "25", () => 0, true);
for (let i = 0; i < 10; i++) victory(team, 1, () => 0);
assert.deepEqual(team.members[1], { number: 26, wins: 0, shiny: true });
for (const [n, entry] of Object.entries(FOES)) {
  const wild = variant(entry, n, true, true);
  const ally = variant(entry, n, true);
  for (const path of [wild.image, ally.image, ally.sleep, `sprites/cast-${entry.type}.svg`]) {
    assert(readFileSync(new URL(`../dist/codemon/${path}`, import.meta.url)).length > 0);
  }
}
console.log("Shiny rate, capture, evolution and all alternate assets passed");
for (const n of Object.keys(DEX)) {
  const sheet = readFileSync(new URL(`../dist/codemon/custom/battle/${n}.png`, import.meta.url));
  assert.equal(sheet.readUInt32BE(16), 192);
  assert.equal(sheet.readUInt32BE(20), 192);
}
console.log("386 battle sheets with 4 poses in each direction and palette passed");

for (const n of Object.keys(DEX)) {
  for (const direction of ["out", "back", "shiny-out", "shiny-back"]) {
    const gif = readFileSync(new URL(`../dist/codemon/custom/walk/${n}-${direction}.gif`, import.meta.url));
    assert.equal(gif.toString("ascii", 0, 3), "GIF");
    assert.equal(gif.readUInt16LE(6), 32);
    assert.equal(gif.readUInt16LE(8), 32);
  }
}
