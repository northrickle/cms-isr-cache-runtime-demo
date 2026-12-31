import { expect } from "vitest";

import { netlifyTest } from "../../support/netlify";

const test = netlifyTest("production");

test("Admin requests require authorization", async ({ edgeRequest }) => {
  // When calling the admin endpoint without a token
  const adminNoAuth = await edgeRequest("/api/cache/revalidate-all", { method: "POST" });

  // Then the endpoint requires authorization
  expect(adminNoAuth.status).toBe(401);
});

test("The webhook token cannot authorize global invalidation", async ({ edgeRequest, site }) => {
  const { env } = site;

  // When using the webhook token to call the admin endpoint
  const adminBadAuth = await edgeRequest("/api/cache/revalidate-all", {
    method: "POST",
    headers: { authorization: `Bearer ${env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN}` },
  });

  // Then the webhook token is rejected
  expect(adminBadAuth.status).toBe(401);
});

test("The Edge Function accepts the admin token", async ({ edgeRequest, site }) => {
  const { env } = site;

  // When using the admin token
  const adminValidAuth = await edgeRequest("/api/cache/revalidate-all", {
    method: "POST",
    headers: { authorization: `Bearer ${env.ADMIN_REVALIDATION_TOKEN}` },
  });

  // Then the Edge Function accepts the request
  expect(adminValidAuth.status).toBe(200);
  expect(adminValidAuth.type).toBe("edge-function");
});
