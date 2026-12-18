import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// src/dex.js only exists after the build copies assets/. Point it at the generated data instead.
const dex = fileURLToPath(new URL("./assets/dex.js", import.meta.url));

export default defineConfig({
  plugins: [
    {
      name: "codemon-dex",
      enforce: "pre",
      resolveId: (source) => (source.endsWith("/dex.js") ? dex : null),
    },
  ],
  test: {
    include: ["tests/**/*.test.js"],
  },
});
