import { expect } from "vitest";
import { signPreviewParams } from "../../support/fixtures";
import { netlifyTest } from "../../support/netlify";

const test = netlifyTest("preview");

test("Unsigned preview requests are forbidden", async ({ edgeRequest }) => {
  // When requesting preview without a signature
  const unsigned = await edgeRequest("/");

  // Then preview requires a valid signature
  expect(unsigned.status).toBe(403);
});

test("Signed preview renders the policy without browser or CDN caching", async ({
  edgeRequest,
  site,
}) => {
  const { env, privacy } = site;

  // When requesting the policy with a valid editor signature
  const signed = await edgeRequest(
    `/en/privacy-policy?${signPreviewParams("123", env.STORYBLOK_DELIVERY_API_TOKEN, String(privacy.id))}`,
  );

  // Then preview renders the policy and disables browser and CDN caching
  expect(signed.status).toBe(200);
  expect(signed.headers.get("cache-control")).toBe("no-store");
  expect(signed.headers.get("netlify-cdn-cache-control")).toBe("no-store");
  const signedHtml = await signed.text();
  expect(signedHtml).toMatch(/<h1[^>]*>Privacy Policy/);
});

for (const path of ["/api/cache/revalidate-all", "/api/cache/revalidate-storyblok"]) {
  test(`Preview blocks POST to ${path}`, async ({ edgeRequest }) => {
    const result = await edgeRequest(path, { method: "POST" });
    expect(result.status).toBe(403);
  });
}
