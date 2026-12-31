import { randomUUID } from "node:crypto";

const requestTimeout = 15_000;

function operationName(path, method) {
  if (method === "POST") return "create";
  if (method === "PUT") return "update";
  if (method === "DELETE") return "delete";
  if (path.endsWith("/publish")) return "publish";
  if (path.endsWith("/unpublish")) return "unpublish";
  return path.startsWith("?") ? "find" : "read";
}

export function createManagementApiClient(space, token) {
  if (!/^\d+$/.test(space) || !token) throw new Error("Missing CMS configuration");
  const base = `https://mapi.storyblok.com/v1/spaces/${space}/stories`;

  return async (path, method = "GET", story) => {
    const operation = operationName(path, method);
    const response = await fetch(base + path, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(requestTimeout),
      headers: { Authorization: token, "Content-Type": "application/json" },
      body: story && JSON.stringify({ story }),
    }).catch((error) => {
      const reason = error.name === "TimeoutError" ? "timeout" : "failed";
      throw new Error(`CMS ${operation} ${reason}`);
    });
    if (method === "GET" && /^\/\d+$/.test(path) && response.status === 404) return null;
    if (!response.ok) throw new Error(`CMS ${operation} HTTP ${response.status}`);
    if (method === "DELETE" || path.endsWith("publish")) return;
    return response.json().catch(() => {
      throw new Error(`CMS ${operation} invalid response`);
    });
  };
}

function testContent(slug, version) {
  const marker = `${slug}-${version}`;
  return {
    component: "page",
    _uid: randomUUID(),
    seo: [{ component: "seo", _uid: randomUUID(), title: marker, noindex: true }],
    body: [
      {
        component: "profile_intro",
        _uid: randomUUID(),
        name: marker,
        role: "Test role",
        location: "Test location",
        description: "Test profile for cache revalidation.",
      },
      {
        component: "contact_section",
        _uid: randomUUID(),
        heading: "Test navigation",
        description: "Test links between language versions.",
        links: ["en", "pl"].map((locale) => ({
          component: "link_item",
          _uid: randomUUID(),
          label: `Test ${locale}`,
          link: { fieldtype: "multilink", linktype: "url", url: `/${locale}/${slug}` },
        })),
      },
    ],
  };
}

export function createTestStory(callManagementApi, slug) {
  if (!/^e2e-cache-revalidation-\d+-\d+$/.test(slug)) throw new Error("Invalid test slug");
  const name = `E2E ${randomUUID()}`;
  let id;
  let attempted = false;
  let deleted = false;

  function verify(story) {
    if (
      !Number.isSafeInteger(story?.id) ||
      story.id <= 0 ||
      (id && story.id !== id) ||
      story.full_slug !== slug ||
      story.name !== name ||
      story.content?.component !== "page" ||
      story.content.seo?.[0]?.noindex !== true
    )
      throw new Error("Unexpected test story");
    return story.id;
  }

  async function find() {
    const { stories } = await callManagementApi(`?with_slug=${slug}`);
    return stories.find((story) => story.full_slug === slug);
  }

  async function owned() {
    if (!id) throw new Error("Missing story ID");
    const result = await callManagementApi("/" + id);
    if (!result || result.story?.deleted_at) return false;
    verify(result.story);
    return true;
  }

  async function deleteAndVerify() {
    await callManagementApi("/" + id, "DELETE");
    if (await owned()) throw new Error("Story still exists after deletion");
    deleted = true;
  }

  async function cleanup() {
    if (!attempted || deleted) return;
    // The creation response may have been lost after the CMS accepted the request.
    if (!id) {
      const match = await find();
      if (!match) throw new Error("Check creation result manually");
      id = verify(match);
    }
    if (await owned()) await deleteAndVerify();
  }

  return {
    async checkAvailable() {
      if (await find()) throw new Error("Slug already exists");
    },
    async create() {
      attempted = true;
      const result = await callManagementApi("", "POST", {
        name,
        slug,
        content: testContent(slug, "A"),
      });
      id = verify(result.story);
    },
    async update() {
      if (!(await owned())) throw new Error("Missing draft");
      await callManagementApi("/" + id, "PUT", { name, slug, content: testContent(slug, "B") });
    },
    async publish() {
      if (!(await owned())) throw new Error("Missing draft");
      await callManagementApi(`/${id}/publish`);
    },
    async unpublish() {
      if (!(await owned())) throw new Error("Missing story");
      await callManagementApi(`/${id}/unpublish`);
    },
    async delete() {
      if (!(await owned())) throw new Error("Missing story before deletion");
      await deleteAndVerify();
    },
    cleanup,
  };
}
