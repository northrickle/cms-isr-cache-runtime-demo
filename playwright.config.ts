import { defineConfig } from "@playwright/test";

export default defineConfig({
  workers: 1,
  testDir: "./tests/e2e/local",
  testMatch: "**/*.spec.ts",
  outputDir: "./test-results",
  use: { browserName: "chromium" },
});
