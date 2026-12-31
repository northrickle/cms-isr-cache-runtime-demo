import { existsSync } from "node:fs";
import { cp, mkdtemp, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { inject, test } from "vitest";
import { copyApplication, createBaseEnv } from "./application";
import { createFixtureServer } from "./fixtures";
import { buildNext, startNext } from "./next";

type Mode = "production" | "preview";
type Environment = ReturnType<typeof createBaseEnv>;

async function prepareBuild(mode: Mode, env: Environment, isEdge: boolean) {
  const workspace = inject("workspace");
  const template = join(workspace, isEdge ? "edge-" + mode : mode);
  // Integration files run sequentially. Only a successful build becomes a template.
  if (!existsSync(template)) {
    const staging = await mkdtemp(join(workspace, "build-"));
    await copyApplication(staging);
    await buildNext(staging, env);
    await rename(staging, template);
  }
  return template;
}

export type Site = Awaited<ReturnType<typeof createFixtureServer>> & {
  base: string;
  directory: string;
  env: Environment;
  read: (path: string) => Promise<{ status: number; html: string }>;
};

export function siteTest(mode: Mode, isEdge = false) {
  return test.extend<{ site: Site }>({
    site: async ({}, runTest) => {
      const directory = await mkdtemp(join(inject("workspace"), "site-"));
      const cms = await createFixtureServer({ publishedSite: true });
      try {
        const env = {
          ...createBaseEnv(cms.port),
          STORYBLOK_IS_PREVIEW: String(mode === "preview"),
          STORYBLOK_EDITOR_PL_LANGUAGE_ID: "4567",
        };
        if (!isEdge) {
          env.PRIVACY_POLICY_URL = "https://public.example.com/privacy";
          if (mode === "preview") {
            env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN = "";
            env.STORYBLOK_WEBHOOK_EDGE_SECRET = "";
            env.ADMIN_REVALIDATION_TOKEN = "";
          }
        }
        const template = await prepareBuild(mode, env, isEdge);
        // Discard build-time requests so even the first scenario starts with an empty log.
        cms.reads.length = 0;
        await cp(template, directory, { recursive: true });
        const server = await startNext(directory, env);
        try {
          const base = server.origin;
          async function read(path: string) {
            const response = await fetch(base + path);
            return { status: response.status, html: await response.text() };
          }
          await runTest({ ...cms, base, env, directory, read });
        } finally {
          await server.stop();
        }
      } finally {
        cms.fixture.closeAllConnections();
        await new Promise<void>((resolve) => cms.fixture.close(() => resolve()));
        await rm(directory, { recursive: true, force: true });
      }
    },
  });
}
