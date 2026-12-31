import { expect, test } from "vitest";
import type { ContentStory, PageBlok } from "@/types/storyblok";
import {
  assetDimensions,
  linkHref,
  linkLabel,
  localizedStoryPath,
  safeHref,
  storyPath,
} from "./content";
import { siteUrl, storyMetadata } from "./stories/metadata";

function story(content: PageBlok): ContentStory {
  return {
    name: "Story name",
    uuid: "fixture-uuid",
    full_slug: "services/test",
    content,
  } as ContentStory;
}

test("builds public paths from the Storyblok slug", () => {
  // Given
  const nested = "services/café";

  // When
  const home = storyPath("home");
  const path = storyPath(nested);

  // Then
  expect(home).toBe("/");
  expect(storyPath("/home/")).toBe("/");
  expect(localizedStoryPath("/home/", "en")).toBe("/en");
  expect(storyPath("/services/café/")).toBe("/services/café");
  expect(path).toBe("/services/café");
});

test("Story links use the current slug and encode anchors", () => {
  expect(linkHref({ linktype: "story", story: { full_slug: "/home/" } })).toBe("/");
  expect(
    linkHref({
      linktype: "story",
      cached_url: "old",
      story: { full_slug: "services/test", name: "Services" },
      anchor: "café",
    }),
  ).toBe("/services/test#caf%C3%A9");
});

test("Story labels use the resolved name", () => {
  expect(linkLabel({ linktype: "story", story: { full_slug: "services", name: "Services" } })).toBe(
    "Services",
  );
});

test("Non-story links preserve email, telephone, asset and fragment destinations", () => {
  expect(linkHref({ linktype: "email", email: "test@example.com" })).toBe(
    "mailto:test@example.com",
  );
  expect(linkHref({ linktype: "url", url: "tel:+12025550123" })).toBe("tel:+12025550123");
  expect(linkHref({ linktype: "asset", url: "https://a.storyblok.com/f/1/file.pdf" })).toBe(
    "https://a.storyblok.com/f/1/file.pdf",
  );
  expect(linkHref({ linktype: "url", url: "#contact" })).toBe("#contact");
});

test.each([
  "javascript:alert(1)",
  "data:text/html,test",
  "//example.com",
  "/\\example.com",
  "java\nscript:alert(1)",
])("Unsafe URL %j is rejected by both link entry points", (value) => {
  expect(safeHref(value)).toBeUndefined();
  expect(linkHref({ linktype: "url", url: value })).toBeUndefined();
});

test("story links omit unavailable targets instead of breaking the page", () => {
  for (const link of [
    { linktype: "story" as const },
    { linktype: "story" as const, id: "unresolved" },
    { linktype: "story" as const, cached_url: "old-slug" },
    { linktype: "story" as const, story: { full_slug: "" } },
    { linktype: "story" as const, story: { full_slug: "   " } },
  ]) {
    expect(linkHref(link)).toBeUndefined();
  }
  expect(linkHref()).toBeUndefined();
});

test("images use metadata or Storyblok filename dimensions", () => {
  expect(assetDimensions({ filename: "https://a.storyblok.com/f/1/800x600/id/test.jpg" })).toEqual({
    width: 800,
    height: 600,
  });
  expect(assetDimensions({ meta_data: { width: 1200, height: 900 } })).toEqual({
    width: 1200,
    height: 900,
  });
  expect(assetDimensions({ filename: "/test.png" })).toBe(undefined);
});

test("SITE_URL is optional and validates absolute HTTP(S) addresses", () => {
  expect(siteUrl("  ")).toBe(undefined);
  expect(siteUrl("https://example.com")?.href).toBe("https://example.com/");
});

test.each([
  "example.com",
  "ftp://example.com",
  "https://user:pass@example.com",
  "https://example.com?q=test",
  "https://example.com#test",
])("SITE_URL rejects %s", (value) => {
  expect(() => siteUrl(value)).toThrow();
});

test("SEO metadata uses CMS fields and only resolves internal canonical with SITE_URL", () => {
  const reference = story({
    component: "page",
    _uid: "page",
    seo: [
      {
        component: "seo",
        _uid: "seo",
        title: "Page title",
        description: "Page description",
        og_title: "OG",
        og_description: "Open Graph description",
        og_image: { filename: "https://a.storyblok.com/f/1/100x100/image.png", alt: "Cover image" },
        noindex: true,
        canonical: { linktype: "story", story: { full_slug: "home" } },
      },
    ],
  });
  const withoutBase = storyMetadata(reference);
  expect(withoutBase.title).toBe("Page title");
  expect(withoutBase.description).toBe("Page description");
  expect(withoutBase.robots).toEqual({ index: false });
  expect(withoutBase.alternates).toBe(undefined);
  expect(withoutBase.metadataBase).toBe(undefined);
  expect(withoutBase.openGraph).toEqual({
    title: "OG",
    description: "Open Graph description",
    images: [{ url: "https://a.storyblok.com/f/1/100x100/image.png", alt: "Cover image" }],
  });
  expect(storyMetadata(reference, siteUrl("https://example.com")).alternates).toEqual({
    canonical: "https://example.com/",
  });
});

test("An external canonical URL works without SITE_URL", () => {
  const reference = story({
    component: "page",
    _uid: "page",
    seo: [
      {
        component: "seo",
        _uid: "seo",
        canonical: { linktype: "url", url: "https://other.example/test" },
      },
    ],
  });
  expect(storyMetadata(reference).alternates).toEqual({
    canonical: "https://other.example/test",
  });
});

test("story name provides a metadata title fallback", () => {
  expect(storyMetadata(story({ component: "page", _uid: "page" })).title).toBe("Story name");
});
