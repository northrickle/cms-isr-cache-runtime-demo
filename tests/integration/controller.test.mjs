import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";
import { connect } from "../e2e/production/controller/browser.mjs";
import { runScenario } from "../e2e/production/controller/scenario.mjs";
import {
  createManagementApiClient,
  createTestStory,
} from "../e2e/production/controller/storyblok.mjs";

const slug = "e2e-cache-revalidation-1-2";

test("Both story versions include the required profile and contact fields", async () => {
  let draft;
  const story = createTestStory(async (path, method, payload) => {
    if (method === "POST" || method === "PUT") {
      draft = { ...payload, full_slug: slug, id: 7 };
    }
    return { story: draft };
  }, slug);

  for (const save of [story.create, story.update]) {
    await save();
    const profile = draft.content.body.find((block) => block.component === "profile_intro");
    const contact = draft.content.body.find((block) => block.component === "contact_section");
    for (const field of ["role", "location", "description"]) {
      assert.ok(profile[field]?.trim(), `Missing profile_intro.${field}`);
    }
    assert.ok(contact.description?.trim(), "Missing contact_section.description");
  }
});

test("Cleanup accepts a deleted story but reports a still active story after DELETE", async () => {
  let draft;
  let deletionCount = 0;
  const story = createTestStory(async (path, method, payload) => {
    if (method === "POST") draft = { ...payload, full_slug: slug, id: 7, deleted_at: null };
    if (method === "DELETE") deletionCount++;
    return { story: draft };
  }, slug);

  await story.create();
  await assert.rejects(story.delete, /Story still exists after deletion/);
  draft.deleted_at = "2026-01-01T10:00:00Z";
  await story.cleanup();
  assert.equal(deletionCount, 1);
});

test("A rejected publication and failed deletion check identify both operations safely", async (t) => {
  let draft;
  let deleted = false;
  t.mock.method(globalThis, "fetch", async (url, { method, body }) => {
    if (method === "POST") {
      draft = { ...JSON.parse(body).story, full_slug: slug, id: 7 };
      return Response.json({ story: draft });
    }
    if (url.endsWith("/7/publish")) return new Response("private response", { status: 422 });
    if (method === "DELETE") {
      deleted = true;
      return new Response(null, { status: 204 });
    }
    if (deleted) throw new Error("private connection details");
    if (url.endsWith("/7")) return Response.json({ story: draft });
    return Response.json({ stories: [] });
  });

  const story = createTestStory(createManagementApiClient("1", "test"), slug);
  const browser = { send() {}, close() {} };
  await assert.rejects(runScenario(story, browser, {}), {
    message: "First publication: CMS publish HTTP 422, CMS cleanup read failed",
  });
});

test("a missing story fails the deletion step but needs no cleanup", async () => {
  const story = createTestStory(async (path, method, payload) => {
    if (method === "POST") return { story: { ...payload, full_slug: slug, id: 7 } };
    assert.equal(path, "/7");
    assert.notEqual(method, "DELETE");
    return null;
  }, slug);

  await story.create();
  await assert.rejects(story.delete, /Missing story before deletion/);
  await story.cleanup();
});

function createCmsWithLostCreationResponse() {
  let storedStory;
  const deletionRequests = [];

  async function callManagementApi(path, method, payload) {
    if (method === "POST") {
      storedStory = { ...payload, full_slug: slug, id: 7 };
      throw new Error("Connection lost");
    }

    if (method === "DELETE") {
      deletionRequests.push(path);
      storedStory = undefined;
      return;
    }

    if (path.startsWith("?")) return { stories: storedStory ? [storedStory] : [] };
    return storedStory ? { story: storedStory } : null;
  }

  return {
    callManagementApi,
    deletionRequests,
    get storedStory() {
      return storedStory;
    },
  };
}

test("Cleanup finds and deletes the test story after the creation response is lost", async () => {
  // Given
  const cms = createCmsWithLostCreationResponse();
  const story = createTestStory(cms.callManagementApi, slug);
  await assert.rejects(story.create, /Connection lost/);

  // When
  await story.cleanup();

  // Then
  assert.deepEqual(cms.deletionRequests, ["/7"]);
  assert.equal(cms.storedStory, undefined);
});

test("Cleanup refuses a story with the same slug but a different name", async () => {
  // Given
  const cms = createCmsWithLostCreationResponse();
  const story = createTestStory(cms.callManagementApi, slug);
  await assert.rejects(story.create, /Connection lost/);
  cms.storedStory.name = "Another editor";

  // When
  const cleanup = story.cleanup();

  // Then
  await assert.rejects(cleanup, /Unexpected test story/);
  assert.deepEqual(cms.deletionRequests, []);
});

const commands = ["infrastructure.published", "user.reload", "user.revisit"];
for (const [index, failedCommand] of commands.entries()) {
  test(`A stale ${failedCommand} reports the command and stops before later checks`, async () => {
    const events = [];
    const story = {
      checkAvailable() {},
      create() {},
      publish() {},
      update() {},
      cleanup() {
        events.push("CMS cleanup");
      },
    };
    const browser = {
      send(command, { version } = {}) {
        if (version !== "B") return;
        events.push(command);
        if (command === failedCommand) throw new Error("STALE_CONTENT");
      },
      close() {
        events.push("browser cleanup");
      },
    };

    await assert.rejects(runScenario(story, browser, {}), {
      message: `Published update (${failedCommand}): STALE_CONTENT`,
    });
    assert.deepEqual(events, [...commands.slice(0, index + 1), "CMS cleanup", "browser cleanup"]);
  });
}

test("reports the initial failure and attempts both cleanups without logging private errors", async () => {
  const finished = [];
  const story = {
    checkAvailable() {},
    create() {},
    cleanup() {
      finished.push("CMS");
      throw new Error("private response");
    },
  };
  const browser = {
    send(command) {
      if (command === "infrastructure.private") throw new Error("STALE_CONTENT");
    },
    close() {
      finished.push("browser");
    },
  };
  await assert.rejects(runScenario(story, browser, {}), {
    message: "Private draft (infrastructure.private): STALE_CONTENT, CMS cleanup failed",
  });
  assert.deepEqual(finished, ["CMS", "browser"]);
});

test("a silent browser cannot block the controller indefinitely", async () => {
  const child = spawn(process.execPath, ["-e", "process.stdin.resume()"]);
  const browser = connect(child, 100);
  try {
    await assert.rejects(browser.send("start"), /TIMEOUT/);
  } finally {
    await browser.close();
  }
});
