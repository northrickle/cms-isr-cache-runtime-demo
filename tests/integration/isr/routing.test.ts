import { expect } from "vitest";

import { siteTest } from "../../support/site";

const test = siteTest("production");

test("Public pages render in both languages and link to the policy", async ({ site }) => {
  const { read } = site;

  // When
  const initialHome = await read("/");
  const initialPrivacy = await read("/privacy-policy");
  const polishHome = await read("/pl");
  const polishPolicy = await read("/pl/privacy-policy");

  // Then
  expect(polishHome.html).toMatch(/<html lang="pl"/);
  expect(polishPolicy.html).toMatch(/<h1[^>]*>Privacy Policy for Poland/);
  expect(initialHome.status).toBe(200);
  expect(initialHome.html).toMatch(/<h1[^>]*>Alex/);
  expect(initialHome.html).toMatch(/<footer[^>]*>[\s\S]*?href="\/en\/privacy-policy"/);
  expect(initialPrivacy.status).toBe(200);
  expect(initialPrivacy.html).toMatch(/<h1[^>]*>Privacy Policy/);
  expect((await read("/polish-data-privacy")).status).toBe(200);
});

test("Technical settings have no public route", async ({ site }) => {
  const { read } = site;
  const directSettings = await read("/site_settings");
  expect(directSettings.status).toBe(404);
});

test("The sitemap lists localized public pages and excludes settings", async ({ site }) => {
  const { read } = site;
  const sitemap = await read("/sitemap.xml");
  expect(sitemap.html).toMatch(/<loc>[^<]*\/en\/privacy-policy<\/loc>/);
  expect(sitemap.html).toMatch(/<loc>[^<]*\/pl\/privacy-policy<\/loc>/);
  expect(sitemap.html).not.toMatch(/site_settings/);
  expect(sitemap.html).toMatch(/<loc>[^<]*\/en\/polish-data-privacy<\/loc>/);
});
