import { expect } from "vitest";
import { createWebhook } from "../../support/cache";
import { story, setHeading } from "../../support/fixtures";
import { siteTest, type Site } from "../../support/site";

const test = siteTest("production");

function storyEvents(site: Site, draft: ReturnType<typeof story>) {
  const webhook = createWebhook(site);
  return async (action: "published" | "unpublished" | "deleted") => {
    const response = await webhook(action, draft.uuid, draft.slug);
    expect(response.status, "Expected the " + action + " webhook to succeed").toBe(200);
  };
}

test("An event without a UUID leaves the cached page intact", async ({ site }) => {
  const { read, home, publishStory } = site;
  const webhook = createWebhook(site);

  // Given
  await read("/");
  setHeading(home, "PublishedName");
  publishStory(home);
  expect((await read("/")).html).toMatch(/<h1[^>]*>Alex/);

  // When receiving the publication webhook and revisiting the homepage
  const missingUuid = await webhook("published", home.uuid, "home", { story_uuid: undefined });

  // Then an event without a UUID leaves the cached page intact
  expect(missingUuid.status).toBe(400);
  expect((await read("/")).html).toMatch(/<h1[^>]*>Alex/);
});

test("A publication refreshes both languages on demand", async ({ site }) => {
  const { read, home, publishStory, readCount } = site;
  const webhook = createWebhook(site);

  // Given
  await read("/");
  await read("/pl");
  setHeading(home, "PublishedName");
  publishStory(home);
  expect((await read("/")).html).toMatch(/<h1[^>]*>Alex/);
  const slug = home.slug;
  const before = readCount(slug);

  // When receiving a valid publication event
  const homeWebhook = await webhook("published", home.uuid, "home");
  expect(readCount(slug), "Publication must wait for a visit").toBe(before);
  const publishedHome = await read("/");

  // Then the homepage shows the new heading
  expect(homeWebhook.status).toBe(200);
  expect(publishedHome.html).toMatch(/PublishedName/);
  expect((await read("/pl")).html).toMatch(/PublishedName/);
  expect(readCount(slug), "The next visit must fetch the published story").toBeGreaterThan(before);
});

test("Publishing a draft replaces a cached 404 and adds the URL to the sitemap", async ({
  site,
}) => {
  const { read, stories, publishStory, port: fixturePort } = site;
  const webhook = createWebhook(site);

  // Given
  const futureDraft = story(43, "future", "Future page");
  stories.push(futureDraft);
  await read("/sitemap.xml");

  // When visiting its public URL and querying the draft Delivery API
  const unpublished = await read("/future");
  const draftResponse = await fetch(
    `http://127.0.0.1:${fixturePort}/v2/cdn/stories/future?version=draft`,
  );

  // Then the public page returns 404 and the draft is available to preview
  expect(unpublished.status).toBe(404);
  expect(draftResponse.status).toBe(200);
  expect((await draftResponse.json()).story.id).toBe(futureDraft.id);

  // When receiving the publication webhook and revisiting the path
  publishStory(futureDraft);
  const futureWebhook = await webhook("published", futureDraft.uuid, "future");
  const future = await read("/future");

  // Then the previously missing route is available
  expect(futureWebhook.status).toBe(200);
  expect(future.status).toBe(200);
  expect((await read("/sitemap.xml")).html).toMatch(/<loc>[^<]*\/en\/future<\/loc>/);
});

test("Repeated publication of a noindex story updates metadata and removes the sitemap entry", async ({
  site,
}) => {
  const { read, stories, publishStory } = site;

  // Given
  const futureDraft = story(43, "future", "Future page");
  stories.push(futureDraft);
  const url = "/" + futureDraft.slug;
  const notify = storyEvents(site, futureDraft);
  publishStory(futureDraft);
  await notify("published");
  expect((await read(url)).status).toBe(200);
  expect((await read("/sitemap.xml")).html).toMatch(/\/future</);
  futureDraft.content.seo = [{ title: "Private draft", noindex: true }];
  expect((await read(url)).html).not.toMatch(/Private draft/);

  // When
  publishStory(futureDraft);
  await notify("published");
  await notify("published");
  const updated = await read(url);

  // Then
  expect(updated.html).toMatch(/<title>Private draft/);
  expect(updated.html).toMatch(/name="robots"[^>]*noindex/);
  expect((await read("/sitemap.xml")).html).not.toMatch(/\/future</);
});

test("Removing noindex restores a published story to the sitemap", async ({ site }) => {
  // Given
  const page = story(43, "future");
  site.stories.push(page);
  const notify = storyEvents(site, page);
  page.content.seo = [{ title: "Private draft", noindex: true }];
  site.publishStory(page);
  await notify("published");
  expect((await site.read("/sitemap.xml")).html).not.toMatch(/\/future</);

  // When
  delete page.content.seo;
  site.publishStory(page);
  await notify("published");

  // Then
  expect((await site.read("/future")).status).toBe(200);
  expect((await site.read("/sitemap.xml")).html).toMatch(/\/future</);
});

for (const action of ["unpublished", "deleted"] as const) {
  test(`The page and sitemap entry disappear when a story is ${action}`, async ({ site }) => {
    const { read, stories, publishedStories, publishStory } = site;

    // Given
    const futureDraft = story(43, "future", "Future page");
    stories.push(futureDraft);
    const url = "/" + futureDraft.slug;
    const notify = storyEvents(site, futureDraft);
    publishStory(futureDraft);
    await notify("published");
    expect((await read(url)).status).toBe(200);
    expect((await read("/sitemap.xml")).html).toMatch(/\/future</);

    // When
    publishedStories.delete(futureDraft.id);
    if (action === "deleted") stories.splice(stories.indexOf(futureDraft), 1);
    await notify(action);

    // Then
    expect((await read(url)).status, action).toBe(404);
    expect((await read("/sitemap.xml")).html).not.toMatch(/\/future</);
  });
}
