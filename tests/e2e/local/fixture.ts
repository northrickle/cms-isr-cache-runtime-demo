import { rm } from "node:fs/promises";
import { test as base } from "@playwright/test";
import { copyApplication, createBaseEnv, createWorkspace } from "../../support/application";
import { createFixtureServer } from "../../support/fixtures";
import { buildNext, startNext } from "../../support/next";

const workerSetupTimeout = 240_000;

export const test = base.extend<object, { baseUrl: string; isPreview: boolean }>({
  isPreview: [false, { scope: "worker" }],
  baseUrl: [
    async ({ isPreview }, runTest) => {
      const directory = await createWorkspace();
      try {
        await copyApplication(directory);
        const cms = await createFixtureServer({ publishedSite: true });
        try {
          const env = createBaseEnv(cms.port);
          env.STORYBLOK_IS_PREVIEW = String(isPreview);
          await buildNext(directory, env);
          const server = await startNext(directory, env);

          try {
            await runTest(server.origin);
          } finally {
            await server.stop();
          }
        } finally {
          cms.fixture.closeAllConnections();
          await new Promise<void>((resolve) => cms.fixture.close(() => resolve()));
        }
      } finally {
        await rm(directory, { force: true, recursive: true });
      }
    },
    { scope: "worker", timeout: workerSetupTimeout },
  ],
});
export const widths = [375, 768, 1440];
