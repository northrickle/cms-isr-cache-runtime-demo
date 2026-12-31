import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";
import { connect } from "../e2e/production/controller/browser.mjs";
import { runScenario } from "../e2e/production/controller/scenario.mjs";
import { createTestStory } from "../e2e/production/controller/storyblok.mjs";

function createFakeManagementApi({ slug, webhook, publishedStories, publishStory, story }) {
  let draft;

  async function callManagementApi(path, method, payload) {
    if (path.startsWith("?")) return { stories: draft ? [draft] : [] };
    if (method === "POST") draft = { ...story(50, slug), ...payload };
    if (method === "PUT") Object.assign(draft, payload);
    if (method === "DELETE" || path.endsWith("publish")) {
      const action =
        method === "DELETE" ? "deleted" : path.endsWith("unpublish") ? "unpublished" : "published";
      if (action === "published") publishStory(draft);
      else publishedStories.delete(draft.id);
      expect((await webhook(action, draft.uuid, slug)).status).toBe(200);
      if (method === "DELETE") draft = undefined;
      return;
    }
    return draft ? { story: draft } : null;
  }

  return {
    callManagementApi,
    get draft() {
      return draft;
    },
  };
}

// Exercise the production controller and browser against the local Next build.
export async function rehearse({ base, webhook, publishedStories, publishStory, story }) {
  const slug = "e2e-cache-revalidation-1-1";
  const cms = createFakeManagementApi({ slug, webhook, publishedStories, publishStory, story });

  const runner = fileURLToPath(new URL("../e2e/production/browser/runner.ts", import.meta.url));
  const child = spawn(process.execPath, [runner], {
    env: { HOME: process.env.HOME, PATH: process.env.PATH, LOCAL_FIXTURE: "1" },
    stdio: ["pipe", "pipe", "inherit"],
  });

  await runScenario(createTestStory(cms.callManagementApi, slug), connect(child), {
    origin: base,
    slug,
  });
  expect(cms.draft).toBeUndefined();
}
