import { fileURLToPath } from "node:url";
import { delimiter } from "node:path";
import { defineConfig } from "vitest/config";

// Netlify resolves Deno on import. The npm shim cannot forward shutdown signals.
const denoDirectory = fileURLToPath(new URL("./tests/support/bin/", import.meta.url));
export default defineConfig({
  test: {
    env: { PATH: [denoDirectory, process.env.PATH].join(delimiter) },
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: ["tests/support/workspace.ts"],
    fileParallelism: false,
    testTimeout: 240_000,
    hookTimeout: 240_000,
    reporters: ["verbose"],
  },
});
