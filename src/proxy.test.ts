import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { config, proxy } from "./proxy";

vi.mock("server-only", () => ({}));

const settings = vi.hoisted(() => ({ preview: true }));
vi.mock("@/lib/storyblok/config", () => ({
  get storyblokIsPreview() {
    return settings.preview;
  },
  storyblokSpaceId: "123",
  storyblokRegion: "eu",
  storyblokDeliveryApiToken: "test-preview-token",
}));

beforeEach(() => {
  settings.preview = true;
  vi.stubEnv("STORYBLOK_EDITOR_PL_LANGUAGE_ID", "4567");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-16T10:00:00Z"));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function signedUrl(path: string) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const url = new URL(path, "https://preview.example.com");
  url.search = new URLSearchParams({
    _storyblok: "456",
    "_storyblok_tk[space_id]": "123",
    "_storyblok_tk[timestamp]": timestamp,
    "_storyblok_tk[token]": createHash("sha1")
      .update(`123:test-preview-token:${timestamp}`)
      .digest("hex"),
  }).toString();
  return url;
}

function withoutQuery(url: URL) {
  const copy = new URL(url);
  copy.search = "";
  return copy;
}

test.each<Record<string, string>>([
  {},
  { "sec-fetch-dest": "document" },
  { "sec-fetch-dest": "iframe" },
  { rsc: "1" },
  { "next-router-prefetch": "1", purpose: "prefetch" },
])("preview requires a signature with request headers %o", (headers) => {
  // Given
  const url = signedUrl("/en/page");

  // When
  const rejected = proxy(new NextRequest(withoutQuery(url), { headers }));
  const accepted = proxy(new NextRequest(url, { headers }));

  // Then
  expect(rejected.status).toBe(403);
  expect(accepted.headers.get("x-middleware-next")).toBe("1");
});

test.each([true, false])("preview sets response protections (signed: %s)", async (isSigned) => {
  // Given
  const signed = signedUrl("/en/page");
  const url = isSigned ? signed : withoutQuery(signed);

  // When
  const response = proxy(new NextRequest(url));

  // Then
  expect(response.headers.get("content-security-policy")).toBe(
    "frame-ancestors https://app.storyblok.com",
  );
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("netlify-cdn-cache-control")).toBe("no-store");
  expect(response.headers.has("set-cookie")).toBe(false);
  if (!isSigned) expect(await response.text()).toBe("Forbidden");
});

test.each([
  ["/", "default", "/en"],
  ["/pl/page", "default", "/en/page"],
  ["/pl/page", "en", "/en/page"],
  ["/page", "7890", "/en/page"],
  ["/page", undefined, "/en/page"],
  ["/en/page", "4567", "/pl/page"],
  ["/en/page", "pl", "/pl/page"],
])("redirects signed preview URL %s for editor language %s", (path, language, target) => {
  // Given
  const url = signedUrl(path);
  if (language !== undefined) url.searchParams.set("_storyblok_lang", language);
  const destination = new URL(target, url);
  destination.search = url.search;

  // When
  const response = proxy(new NextRequest(url, { headers: { "accept-language": "pl" } }));
  const location = response.headers.get("location");

  // Then
  expect(response.status).toBe(307);
  expect(location).toBe(destination.href);
  expect(response.headers.get("cache-control")).toBe("no-store");
  if (!location) throw new Error("Missing preview redirect location");

  // When following the redirect
  const redirected = proxy(new NextRequest(location));

  // Then the redirected request continues without another redirect
  expect(redirected.headers.get("x-middleware-next")).toBe("1");
  expect(redirected.headers.get("location")).toBeNull();
});

test.each([undefined, "7890"])("preserves /pl for editor language %s", (language) => {
  // Given
  const url = signedUrl("/pl/page");
  if (language !== undefined) url.searchParams.set("_storyblok_lang", language);

  // When
  const response = proxy(new NextRequest(url));

  // Then the request continues on /pl without a redirect or rewrite.
  expect(response.status).toBe(200);
  expect(response.headers.get("location")).toBeNull();
  expect(response.headers.get("x-middleware-rewrite")).toBeNull();
  expect(response.headers.get("x-middleware-next")).toBe("1");
});

test("rejects duplicate editor languages even when the first is pl", () => {
  // Given
  const url = signedUrl("/pl/page");
  url.searchParams.append("_storyblok_lang", "pl");
  url.searchParams.append("_storyblok_lang", "4567");
  const request = new NextRequest(url);

  // When
  const response = proxy(request);

  // Then
  expect(response.status).toBe(403);
});

test("preview rejects a previously accepted signature after it expires", () => {
  // Given
  const url = signedUrl("/en");
  const accepted = proxy(new NextRequest(url));
  expect(accepted.headers.get("x-middleware-next")).toBe("1");

  // When
  vi.advanceTimersByTime(3_600_000);
  const expired = proxy(new NextRequest(url));

  // Then
  expect(expired.status).toBe(403);
});

test("production serves the requested locale without storing a preference", () => {
  // Given
  settings.preview = false;
  const request = new NextRequest("https://www.example.com/en", {
    headers: { "accept-language": "pl" },
  });

  // When
  const response = proxy(request);

  // Then
  expect(response.status).toBe(200);
  expect(response.headers.get("location")).toBeNull();
  const destination = response.headers.get("x-middleware-rewrite") ?? request.url;
  expect(new URL(destination).pathname).toBe("/en");
  expect(response.headers.has("content-security-policy")).toBe(false);
  expect(response.headers.has("cache-control")).toBe(false);
  expect(response.headers.has("set-cookie")).toBe(false);
});

test("production redirects an unprefixed URL using the browser language", () => {
  // Given
  settings.preview = false;
  const request = new NextRequest("https://www.example.com/", {
    headers: { "accept-language": "pl", cookie: "NEXT_LOCALE=en" },
  });

  // When
  const response = proxy(request);

  // Then
  expect(response.headers.get("location")).toBe("https://www.example.com/pl");
  expect(response.headers.has("set-cookie")).toBe(false);
});

test("preview requires a valid signature for Server Action POST requests", () => {
  // Given
  const options = { method: "POST", headers: { "next-action": "live-edit-action" } };
  const url = signedUrl("/en");

  // When
  const unsigned = proxy(new NextRequest(withoutQuery(url), options));
  const signed = proxy(new NextRequest(url, options));
  vi.advanceTimersByTime(3_600_000);
  const expired = proxy(new NextRequest(url, options));

  // Then
  expect(unsigned.status).toBe(403);
  expect(signed.headers.get("x-middleware-next")).toBe("1");
  expect(expired.status).toBe(403);
});

test.each<Record<string, string>>([
  {},
  { "next-action": "live-edit-action" },
  { "content-type": "multipart/form-data; boundary=test" },
])("production rejects POST requests with headers %o", (headers) => {
  // Given
  settings.preview = false;
  const request = new NextRequest(signedUrl("/en"), { method: "POST", headers });

  // When
  const response = proxy(request);

  // Then
  expect(response.status).toBe(403);
});

test.each([
  "/",
  "/services/consulting",
  "/story.with.dots",
  "/api/content",
  "/_next/data/build/page.json",
])("proxy matcher includes content path %s", (url) =>
  expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url })).toBe(true),
);

test.each(["/api/cache/revalidate-storyblok", "/api/cache/revalidate-all"])(
  "proxy forwards POST to %s only in production and only at the exact path",
  (path) => {
    // Given
    const options = { method: "POST" };
    const productionUrl = new URL(path, "https://deploy.example.com");
    const extraPathUrl = new URL(path + "/extra", productionUrl);
    const previewRequest = new NextRequest(signedUrl(path), options);

    // When
    const preview = proxy(previewRequest);
    settings.preview = false;
    const production = proxy(new NextRequest(productionUrl, options));
    const extraPath = proxy(new NextRequest(extraPathUrl, options));

    // Then
    expect(preview.status).toBe(403);
    expect(production.headers.get("x-middleware-next")).toBe("1");
    expect(extraPath.status).toBe(403);
  },
);

test.each(["/_next/static/chunks/main.js", "/_next/image?url=test", "/favicon.ico"])(
  "proxy matcher excludes technical asset %s",
  (url) => expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url })).toBe(false),
);

test("proxy matcher includes stories under the brand prefix", () => {
  const url = "/brand/example";
  expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url })).toBe(true);
});

test.each([true, false])(
  "forbidden HTML links to the public policy (preview: %s)",
  async (preview) => {
    // Given
    settings.preview = preview;
    const policyUrl = "https://public.example.com/privacy";
    vi.stubEnv("PRIVACY_POLICY_URL", policyUrl);
    try {
      const request = new NextRequest("https://site.example.com/", {
        method: preview ? "GET" : "POST",
        headers: { accept: "text/html" },
      });

      // When
      const response = proxy(request);

      // Then
      expect(response.status).toBe(403);
      expect(response.headers.get("content-type")).toContain("text/html");
      const html = await response.text();
      expect(html).toContain(`href="${policyUrl}"`);
      expect(html).toContain('target="_blank"');
      expect(html).toContain('Polityka prywatności / <span lang="en">Privacy Policy</span>');
    } finally {
      vi.unstubAllEnvs();
    }
  },
);
