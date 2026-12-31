import { expect } from "vitest";
import { createWebhook } from "../../support/cache";
import { siteTest } from "../../support/site";

const test = siteTest("production");

test("Publishing settings refreshes both footers without refetching page content", async ({
  site,
}) => {
  const { read, settings, readCount, publishStory } = site;
  const webhook = createWebhook(site);

  // Given cached pages and updated navigation labels in the Delivery API
  // Replace the pre-rendered home with a runtime cache entry before measuring reads.
  expect((await webhook("published", site.home.uuid, site.home.slug)).status).toBe(200);
  await read("/");
  await read("/privacy-policy");
  const homeReads = readCount("home");
  const privacyReads = readCount("privacy-policy");
  const settingsReads = readCount("site_settings");
  settings.content.footer_links![0].label = "Updated footer navigation";

  // When publishing the settings change and revisiting both pages
  publishStory(settings);
  const settingsWebhook = await webhook("published", settings.uuid, settings.slug);
  const updatedHome = await read("/");
  const updatedPrivacy = await read("/privacy-policy");

  // Then the footer refreshes with one settings read and no story refresh
  expect(settingsWebhook.status).toBe(200);
  for (const { html } of [updatedHome, updatedPrivacy]) {
    expect(html).toMatch(/<footer[^>]*>[\s\S]*?Updated footer navigation[\s\S]*?<\/footer>/);
  }
  expect(readCount("site_settings")).toBe(settingsReads + 1);
  expect(readCount("home")).toBe(homeReads);
  expect(readCount("privacy-policy")).toBe(privacyReads);
});

test("Moving a policy updates links and the sitemap while preserving unrelated entries", async ({
  site,
}) => {
  const { read, privacy, readCount, publishStory } = site;
  const webhook = createWebhook(site);

  // Given
  await read("/");
  await read("/privacy-policy");
  await read("/sitemap.xml");
  await read("/unrelated");
  const unrelatedReads = readCount("unrelated");
  privacy.full_slug = privacy.slug = "privacy-renamed";

  // When receiving the move webhook and revisiting affected and independent paths
  publishStory(privacy);
  const moveWebhook = await webhook("moved", privacy.uuid, privacy.slug, {
    old_full_slug: "privacy-policy",
  });
  const oldPrivacy = await read("/privacy-policy");
  const movedPrivacy = await read("/privacy-renamed");
  const homeAfterMove = await read("/");
  const sitemapAfterMove = await read("/sitemap.xml");
  await read("/unrelated");

  // Then the old route expires, the content link changes, and independent content stays cached
  expect(moveWebhook.status).toBe(200);
  expect(oldPrivacy.status).toBe(404);
  expect(movedPrivacy.status).toBe(200);
  expect(sitemapAfterMove.html).toMatch(/<loc>[^<]*\/en\/privacy-renamed<\/loc>/);
  expect(sitemapAfterMove.html).not.toMatch(/privacy-policy/);
  expect(homeAfterMove.html).toMatch(/<footer[^>]*>[\s\S]*?href="\/en\/privacy-renamed"/);
  expect(readCount("unrelated")).toBe(unrelatedReads);
});
