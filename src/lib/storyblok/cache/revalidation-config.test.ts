import { afterEach, beforeEach, expect, test, vi } from "vitest";

const settings = vi.hoisted(() => ({ preview: false }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/storyblok/config", () => ({
  get storyblokIsPreview() {
    return settings.preview;
  },
}));

beforeEach(() => {
  vi.resetModules();
  settings.preview = false;
  vi.stubEnv("STORYBLOK_WEBHOOK_REVALIDATION_TOKEN", "a".repeat(64));
  vi.stubEnv("ADMIN_REVALIDATION_TOKEN", "b".repeat(64));
});
afterEach(() => vi.unstubAllEnvs());

test.each(["STORYBLOK_WEBHOOK_REVALIDATION_TOKEN", "STORYBLOK_WEBHOOK_EDGE_SECRET"])(
  "rejects reusing %s as the administrative credential",
  async (key) => {
    // Given
    vi.stubEnv(key, "b".repeat(64));

    // When
    const config = import("./revalidation-config");

    // Then
    await expect(config).rejects.toThrow("must differ");
  },
);

test("preview requires no invalidation credentials", async () => {
  // Given
  settings.preview = true;
  vi.stubEnv("STORYBLOK_WEBHOOK_REVALIDATION_TOKEN", undefined);
  vi.stubEnv("STORYBLOK_WEBHOOK_EDGE_SECRET", undefined);
  vi.stubEnv("ADMIN_REVALIDATION_TOKEN", undefined);

  // When
  const config = await import("./revalidation-config");

  // Then
  expect(config.adminRevalidationToken).toBeUndefined();
  expect(config.storyblokWebhookRevalidationToken).toBeUndefined();
  expect(config.storyblokWebhookEdgeSecret).toBeUndefined();
});
