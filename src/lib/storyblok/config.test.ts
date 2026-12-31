import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("STORYBLOK_IS_PREVIEW", "false");
  vi.stubEnv("STORYBLOK_DELIVERY_API_TOKEN", "test-token");
  vi.stubEnv("STORYBLOK_SPACE_ID", "123");
});
afterEach(() => vi.unstubAllEnvs());

test.each([undefined, "", "1", "TRUE", "preview"])(
  "rejects an invalid preview flag: %s",
  async (value) => {
    vi.stubEnv("STORYBLOK_IS_PREVIEW", value);
    await expect(import("./config")).rejects.toThrow("STORYBLOK_IS_PREVIEW");
  },
);

test("disables preview with the public flag", async () => {
  const config = await import("./config");
  expect(config.storyblokIsPreview).toBe(false);
});

test("enables preview with the preview flag", async () => {
  vi.stubEnv("STORYBLOK_IS_PREVIEW", "true");
  vi.stubEnv("STORYBLOK_SPACE_ID", "123");
  const config = await import("./config");
  expect(config.storyblokIsPreview).toBe(true);
});
