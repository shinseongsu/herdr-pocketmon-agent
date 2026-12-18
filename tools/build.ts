// Compile first. Publish only complete builds, leaving the previous output on type errors.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, watch } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = join(root, "dist");
const output = join(dist, "codemon");
mkdirSync(dist, { recursive: true });

function build() {
  const stage = mkdtempSync(join(dist, ".build-"));
  try {
    execFileSync("tsc", ["--project", "tsconfig.json", "--outDir", stage], { cwd: root, stdio: "inherit" });
    cpSync(join(root, "assets"), stage, { recursive: true, filter: (file) => !file.endsWith(".DS_Store") });
    rmSync(output, { force: true, recursive: true });
    renameSync(stage, output);
    console.log("Built dist/codemon");
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

if (process.argv.includes("--watch")) {
  let pending: ReturnType<typeof setTimeout> | undefined;
  function rebuild() {
    try {
      build();
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
    }
  }
  for (const path of ["src", "assets", "tsconfig.json"]) {
    watch(join(root, path), { recursive: path !== "tsconfig.json" }, () => {
      clearTimeout(pending);
      pending = setTimeout(rebuild, 180);
    });
  }
  console.log("Watching src, assets and tsconfig.json");
  rebuild();
} else build();
