import { expect } from "vitest";

import { netlifyTest } from "../../support/netlify";

const test = netlifyTest("production");

for (const locale of ["pl", "en"]) {
  test(`The ${locale} redirect disables CDN caching`, async ({ edgeRequest }) => {
    const redirect = await edgeRequest("/", {
      headers: { "accept-language": locale },
      redirect: "manual",
    });
    expect(redirect.status).toBe(307);
    expect(new URL(redirect.headers.get("location")!, "http://localhost:8888").pathname).toBe(
      `/${locale}`,
    );
    expect(redirect.headers.get("netlify-cdn-cache-control")).toBe("no-store");
  });
}

test("Public pages render and technical settings stay hidden", async ({ edgeRequest }) => {
  // When requesting the public pages and the technical settings story
  const home = await edgeRequest("/en");
  const privacyPage = await edgeRequest("/en/privacy-policy");
  const settingsPage = await edgeRequest("/en/site_settings");

  // Then both public pages render, and settings return 404
  expect(home.status).toBe(200);
  const homeHtml = await home.text();
  expect(homeHtml).toMatch(/Alex/);
  expect(homeHtml).toMatch(/<footer[^>]*>[\s\S]*?href="\/en\/privacy-policy"/);
  expect(privacyPage.status).toBe(200);
  expect(await privacyPage.text()).toMatch(/<h1[^>]*>Privacy Policy/);
  expect(settingsPage.status).toBe(404);
});

test("Production blocks live-edit POST requests", async ({ edgeRequest }) => {
  // When posting to a public page
  const forbiddenPost = await edgeRequest("/", { method: "POST" });

  // Then production blocks access to the SDK live-edit action
  expect(forbiddenPost.status).toBe(403);
});
