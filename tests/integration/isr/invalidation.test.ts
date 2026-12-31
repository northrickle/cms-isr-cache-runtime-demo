import { expect } from "vitest";
import { createWebhook } from "../../support/cache";
import { story, setHeading } from "../../support/fixtures";
import { siteTest, type Site } from "../../support/site";

const test = siteTest("production");

function invalidateAll(site: Site, token: string) {
  return fetch(site.base + "/api/cache/revalidate-all", {
    method: "POST",
    headers: { authorization: "Bearer " + token },
  });
}

test("A draft remains private after global cache invalidation", async ({ site }) => {
  // Given
  const { home, read, readCount, readVersions, env } = site;
  const slug = home.slug;
  setHeading(home, "PublishedName");
  site.publishStory(home);
  const webhook = createWebhook(site);
  expect((await webhook("published", home.uuid, home.slug)).status).toBe(200);
  expect((await read("/en")).html).toMatch(/<h1[^>]*>PublishedName/);
  setHeading(home, "UnpublishedName");
  const cached = await read("/en");
  expect(cached.html).toMatch(/<h1[^>]*>PublishedName/);
  expect(cached.html).not.toContain("UnpublishedName");

  // When
  const result = await invalidateAll(site, env.ADMIN_REVALIDATION_TOKEN);
  const before = readCount(slug);
  const page = await read("/en");

  // Then
  expect(result.status).toBe(200);
  expect(page.status).toBe(200);
  // An old cached page could hide a request for the draft.
  expect(readCount(slug), "Expected a fresh home story read after invalidation").toBeGreaterThan(
    before,
  );
  expect(readVersions(slug).slice(before)).not.toContain("draft");
  expect(readVersions(slug).at(-1)).toBe("published");
  expect(page.html).toMatch(/<h1[^>]*>PublishedName/);
  expect(page.html).not.toContain("UnpublishedName");
});

test("A webhook token cannot invalidate global entries", async ({ site }) => {
  const { read, env, readCount } = site;

  // Given
  await read("/unrelated");
  const before = readCount("unrelated");

  // When
  const rejected = await invalidateAll(site, env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN);
  await read("/unrelated");

  // Then
  expect(rejected.status).toBe(401);
  expect(readCount("unrelated")).toBe(before);
});

test("Global invalidation refreshes cached pages, missing routes and the sitemap", async ({
  site,
}) => {
  const { read, readCount, stories, publishStory, env } = site;

  // Given a cached 404 and a cached story
  await read("/missing");
  const missingReads = readCount("missing");
  await read("/unrelated");
  const unrelatedReads = readCount("unrelated");
  await read("/sitemap.xml");
  const lateStory = story(44, "late");
  stories.push(lateStory);
  publishStory(lateStory);
  expect((await read("/sitemap.xml")).html).not.toMatch(/<loc>[^<]*\/en\/late<\/loc>/);

  // When
  const accepted = await invalidateAll(site, env.ADMIN_REVALIDATION_TOKEN);
  await read("/missing");
  await read("/unrelated");

  // Then
  expect(accepted.status).toBe(200);
  expect((await read("/sitemap.xml")).html).toMatch(/<loc>[^<]*\/en\/late<\/loc>/);
  expect(readCount("missing"), "The cached 404 must be refreshed").toBeGreaterThan(missingReads);
  expect(readCount("unrelated"), "The cached page must be refreshed").toBeGreaterThan(
    unrelatedReads,
  );
});
