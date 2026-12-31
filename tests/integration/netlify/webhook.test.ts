import { expect } from "vitest";
import { setHeading } from "../../support/fixtures";
import { signedOrigin, netlifyTest } from "../../support/netlify";

const test = netlifyTest("production");

test("The Edge Function rejects a spoofed forwarded IP", async ({ site, edgeRequest }) => {
  const { env } = site;

  // When a webhook request supplies an allowed IP only via the forwarded header
  const blocked = await edgeRequest(
    `/api/cache/revalidate-storyblok?token=${env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN}`,
    { method: "POST", headers: { "x-forwarded-for": "3.121.25.244" }, body: "{}" },
  );

  // Then the Edge Function rejects the request
  expect(blocked.type).toBe("edge-function");
  expect(blocked.status, await blocked.text()).toBe(403);
});

test("A signed webhook refreshes cached home content", async ({ site, edgeRequest }) => {
  const { env, home: homeStory, publishStory } = site;
  const send = signedOrigin(site);
  expect(await (await edgeRequest("/en")).text()).toMatch(/Alex/);

  // Given cached home content and a newer heading in the Delivery API
  const validWebhookUrl = `/api/cache/revalidate-storyblok?token=${env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN}`;
  const webhookBody = JSON.stringify({
    action: "published",
    space_id: 123,
    story_uuid: homeStory.uuid,
    full_slug: "home",
  });

  setHeading(homeStory, "NetlifyPublishedName");
  publishStory(homeStory);

  // When delivering a signed webhook to the origin and revisiting the homepage
  const webhookRes = await send(validWebhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: webhookBody,
  });

  const homeAfter = await edgeRequest("/en");

  // Then the origin accepts the webhook and the rendered heading is refreshed
  expect(webhookRes.type).toBe("signed-origin");
  expect(webhookRes.status).toBe(200);
  expect(await webhookRes.text()).toBe(JSON.stringify({ result: "Revalidated" }));

  expect(await homeAfter.text()).toMatch(/NetlifyPublishedName/);
});

for (const { reason, token, space, status, isOversized } of [
  { reason: "a missing token", token: "", space: 123, status: 401 },
  { reason: "an invalid token", token: "wrongtoken", space: 123, status: 401 },
  { reason: "a different space", token: "valid", space: 999, status: 403 },
  { reason: "a payload above 64 KiB", isOversized: true, token: "valid", space: 123, status: 413 },
]) {
  test(`The origin rejects ${reason}`, async ({ site }) => {
    // Given
    const credential = token === "valid" ? site.env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN : token;
    const query = credential ? "?token=" + credential : "";
    const body = isOversized
      ? "x".repeat(65 * 1024)
      : JSON.stringify({
          action: "published",
          space_id: space,
          story_uuid: site.home.uuid,
          full_slug: "home",
        });

    // When
    const response = await signedOrigin(site)("/api/cache/revalidate-storyblok" + query, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });

    // Then
    expect(response.status).toBe(status);
  });
}
