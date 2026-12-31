import { expect } from "vitest";
import { signPreviewParams, setHeading } from "../../support/fixtures";
import { siteTest } from "../../support/site";

const test = siteTest("preview");

test("Unsigned preview requests show the external privacy link", async ({ site }) => {
  const { base: preview, env } = site;
  const policyUrl = env.PRIVACY_POLICY_URL;
  const unsigned = await fetch(preview, { headers: { accept: "text/html" } });
  expect(unsigned.status).toBe(403);
  expect(await unsigned.text()).toContain(`href="${policyUrl}" target="_blank"`);
});

test("Each signed visit shows the latest page and footer drafts without caching", async ({
  site,
}) => {
  const { base: preview, env, privacy, settings, readCount, readVersions } = site;

  // Given
  privacy.slug = privacy.full_slug = "privacy-renamed";
  const signed = `${preview}/en/privacy-renamed?${signPreviewParams(
    "123",
    env.STORYBLOK_DELIVERY_API_TOKEN,
    String(privacy.id),
  )}`;
  const storyId = privacy.id;
  const before = readCount(storyId);
  for (const heading of ["Privacy Policy", "Updated privacy draft"]) {
    setHeading(privacy, heading);
    settings.content.footer_links![0].label = `Footer for ${heading}`;

    // When
    const response = await fetch(signed);

    // Then each signed response contains the current draft and disables caching
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const html = await response.text();
    expect(html).toContain(`<title>${heading}</title>`);
    expect(html).toMatch(new RegExp(`<h1[^>]*>${heading}`));
    expect(html).toMatch(new RegExp(`Footer for ${heading}`));
  }
  expect(readVersions(storyId).at(-1)).toBe("draft");
  expect(readVersions("site_settings").at(-1)).toBe("draft");
  expect(readCount(storyId)).toBeGreaterThanOrEqual(before + 2);
});

test("The editor language opens the Polish preview of a moved story", async ({ site }) => {
  const { base: preview, env, privacy } = site;

  // Given
  privacy.slug = privacy.full_slug = "privacy-renamed";
  const signed = `${preview}/en/privacy-renamed?${signPreviewParams(
    "123",
    env.STORYBLOK_DELIVERY_API_TOKEN,
    String(privacy.id),
  )}`;
  const polishSigned = new URL(signed);
  polishSigned.searchParams.set("_storyblok_lang", "4567");

  // When
  const polishDraft = await fetch(polishSigned);

  // Then
  expect(polishDraft.status).toBe(200);
  expect(new URL(polishDraft.url).pathname).toBe("/pl/privacy-renamed");
  expect(await polishDraft.text()).toMatch(/<h1[^>]*>Privacy Policy for Poland/);
  expect(site.readVersions(privacy.id).at(-1)).toBe("draft");
  expect(site.readVersions("site_settings").at(-1)).toBe("draft");
});

for (const path of ["/api/cache/revalidate-all", "/api/cache/revalidate-storyblok"]) {
  test(`Preview rejects requests to ${path}`, async ({ site }) => {
    const { base: preview } = site;
    const response = await fetch(preview + path, { method: "POST" });

    // Then revalidation is rejected
    expect(response.status).toBe(403);
  });
}
