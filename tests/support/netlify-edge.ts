import { afterEach, expect, test, vi } from "vitest";
import type { Context } from "@netlify/edge-functions";
import { verifyProof } from "cms-isr-cache-runtime/edge";
import handler from "../../netlify/edge-functions/storyblok-webhook";

afterEach(() => vi.unstubAllGlobals());
const secret = "c".repeat(64);
function setup(ip: string, allowedIps: string | undefined = "3.121.25.244,35.159.255.4") {
  vi.stubGlobal("Netlify", {
    env: {
      get: (name: string) =>
        ({
          STORYBLOK_WEBHOOK_EDGE_SECRET: secret,
          STORYBLOK_WEBHOOK_ALLOWED_IPS: allowedIps,
          STORYBLOK_IS_PREVIEW: "false",
        })[name],
    },
  });
  const next = vi.fn(async (request?: Request) => {
    void request;
    return new Response("ok");
  });
  return { next, context: { ip, next } as unknown as Context };
}
test.each(["3.121.25.244", "35.159.255.4"])(
  "Edge signs allowed IP %s and preserves body",
  async (ip) => {
    // Given
    const { next, context } = setup(ip);
    const req = new Request("https://site.test/api/cache/revalidate-storyblok?token=abc", {
      method: "POST",
      headers: { "x-storyblok-edge-signature": "forged" },
      body: '{"action":"published"}',
    });
    // When
    const response = await handler(req, context);
    // Then
    expect(response.status).toBe(200);
    const forwarded = next.mock.calls[0][0]!;
    const bytes = new Uint8Array(await forwarded.clone().arrayBuffer());
    expect(await verifyProof(forwarded, bytes, secret, ["3.121.25.244", "35.159.255.4"])).toBe(
      true,
    );
    expect(new TextDecoder().decode(bytes)).toBe('{"action":"published"}');
  },
);
test.each(["", "127.0.0.1", "192.0.2.1"])(
  "Edge rejects IP %s despite forged headers",
  async (ip) => {
    const { next, context } = setup(ip);
    const req = new Request("https://site.test/api/cache/revalidate-storyblok", {
      method: "POST",
      headers: { "x-forwarded-for": "3.121.25.244", "x-nf-client-connection-ip": "3.121.25.244" },
    });
    expect((await handler(req, context)).status).toBe(403);
    expect(next).not.toHaveBeenCalled();
  },
);
test("administrative endpoint passes through from arbitrary IP without proof", async () => {
  const { next, context } = setup("192.0.2.1");
  expect(
    (
      await handler(
        new Request("https://site.test/api/cache/revalidate-all", { method: "POST" }),
        context,
      )
    ).status,
  ).toBe(200);
  expect(next).toHaveBeenCalledOnce();
});

test.each(["", "3.121.25.244,invalid"])(
  "invalid IP configuration blocks the webhook: %s",
  async (allowedIps) => {
    const { next, context } = setup("3.121.25.244", allowedIps);
    const req = new Request("https://site.test/api/cache/revalidate-storyblok", {
      method: "POST",
      body: "{}",
    });
    expect((await handler(req, context)).status).toBe(403);
    expect(next).not.toHaveBeenCalled();
  },
);

test("Edge uses configured addresses instead of the former fixed list", async () => {
  const { next, context } = setup("192.0.2.10", "192.0.2.10");
  const req = new Request("https://site.test/api/cache/revalidate-storyblok", {
    method: "POST",
    body: "{}",
  });
  expect((await handler(req, context)).status).toBe(200);
  const forwarded = next.mock.calls[0][0]!;
  const bytes = new Uint8Array(await forwarded.clone().arrayBuffer());
  expect(await verifyProof(forwarded, bytes, secret, ["192.0.2.10"])).toBe(true);
  expect(await verifyProof(forwarded, bytes, secret, ["3.121.25.244"])).toBe(false);
});
