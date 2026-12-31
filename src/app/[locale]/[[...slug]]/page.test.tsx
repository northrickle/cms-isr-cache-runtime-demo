import type { StoryblokPreviewProps } from "@storyblok/react/rsc";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { signPreviewParams } from "../../../../tests/support/fixtures";
import Page, { generateMetadata } from "./page";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  preview: true,
  update: vi.fn<StoryblokPreviewProps["renderContent"]>(),
  getPageStory: vi.fn(),
  renderPreview: vi.fn(),
}));
vi.mock("@/lib/storyblok/config", () => ({
  get storyblokIsPreview() {
    return mocks.preview;
  },
  storyblokSpaceId: "123",
  storyblokRegion: "eu",
  storyblokDeliveryApiToken: "test-preview-token",
}));
vi.mock("./page-story-adapter", () => ({
  getPageStory: mocks.getPageStory,
}));
vi.mock("@/lib/storyblok/stories/relations", () => ({
  storyblokResolveRelations: ["fixture.reference"],
}));
vi.mock("@storyblok/react/rsc", () => ({
  StoryblokPreview: ({ story, bridgeOptions, renderContent }: StoryblokPreviewProps) => {
    mocks.renderPreview(story, bridgeOptions);
    mocks.update.mockImplementation(renderContent);
    return <main data-preview-story={story.id}>Story content</main>;
  },
}));

beforeEach(() => {
  mocks.preview = true;
  mocks.renderPreview.mockClear();
  mocks.getPageStory.mockReset().mockResolvedValue({
    id: 456,
    name: "Test story",
    full_slug: "new-slug",
    content: { component: "page", _uid: "page", body: [] },
  });
});

function props(slug = ["old-slug"], storyId: string | string[] | undefined = "456") {
  return {
    params: Promise.resolve({ locale: "en", slug }),
    searchParams: Promise.resolve({
      ...Object.fromEntries(signPreviewParams("123", "test-preview-token")),
      _storyblok: storyId,
    }),
  };
}

async function renderPage(pageProps: Parameters<typeof Page>[0]) {
  const errors: unknown[] = [];
  const stream = await renderToReadableStream(await Page(pageProps), {
    onError: (error) => {
      errors.push(error);
    },
  });
  await stream.allReady;
  if (errors.length) throw errors[0];
  return new Response(stream).text();
}

test("preview fetches by editor ID for both content and metadata regardless of the path", async () => {
  // Given
  const pageProps = props();

  // When
  const html = await renderPage(pageProps);
  await generateMetadata(pageProps);

  // Then
  expect(mocks.getPageStory.mock.calls).toEqual([
    [456, "en"],
    [456, "en"],
  ]);
  expect(html).toContain('data-preview-story="456"');
  expect(mocks.renderPreview).toHaveBeenCalledWith(expect.objectContaining({ id: 456 }), {
    preventClicks: true,
    resolveLinks: "link",
    resolveRelations: ["fixture.reference"],
  });
});

test("preview renders and generates metadata for a signed URL with the Polish language code", async () => {
  // Given
  const pageProps = props();
  const polishPageProps = {
    params: Promise.resolve({ ...(await pageProps.params), locale: "pl" }),
    searchParams: Promise.resolve({ ...(await pageProps.searchParams), _storyblok_lang: "pl" }),
  };

  // When
  await renderPage(polishPageProps);
  await generateMetadata(polishPageProps);

  // Then
  expect(mocks.getPageStory.mock.calls).toEqual([
    [456, "pl"],
    [456, "pl"],
  ]);
});

test.each([undefined, ["456", "789"], "../story", "0"])(
  "preview fails before fetching for invalid ID: %s",
  async (id) => {
    // Given
    const pageProps = props(["old-slug"], id ?? []);

    // When
    const rendering = renderPage(pageProps);
    const metadata = generateMetadata(pageProps);

    // Then
    await expect(rendering).rejects.toThrow("Invalid preview request");
    await expect(metadata).rejects.toThrow("Invalid preview request");
    expect(mocks.getPageStory).not.toHaveBeenCalled();
  },
);

test("production ignores editor parameters, fetches by slug and omits Bridge", async () => {
  // Given
  mocks.preview = false;
  const pageProps = props(["services", "café"]);

  // When
  const html = await renderPage(pageProps);
  await generateMetadata(pageProps);

  // Then
  expect(mocks.getPageStory.mock.calls).toEqual([
    [["services", "café"], "en"],
    [["services", "café"], "en"],
  ]);
  expect(html).not.toContain("data-preview-story");
  expect(mocks.renderPreview).not.toHaveBeenCalled();
});

test("API errors propagate without a fallback page", async () => {
  // Given
  const error = new Error("Storyblok unavailable");
  mocks.getPageStory.mockRejectedValue(error);

  // When
  const rendering = renderPage(props());
  const metadata = generateMetadata(props());

  // Then
  await expect(rendering).rejects.toBe(error);
  await expect(metadata).rejects.toBe(error);
});

test.each([
  {
    scenario: "The Polish page URL is canonical by default",
    seo: [],
    expectedCanonical: "/pl/new-slug",
  },
  {
    scenario: "The CMS canonical URL takes precedence over the Polish page URL",
    seo: [{ canonical: { linktype: "url", url: "https://example.com/preferred" } }],
    expectedCanonical: "https://example.com/preferred",
  },
])("$scenario", async ({ seo, expectedCanonical }) => {
  // Given
  mocks.preview = false;
  mocks.getPageStory.mockResolvedValue({
    name: "Test story",
    full_slug: "new-slug",
    content: { component: "page", seo },
  });

  // When
  const metadata = await generateMetadata({
    params: Promise.resolve({ locale: "pl", slug: ["new-slug"] }),
    searchParams: Promise.resolve({}),
  });

  // Then
  expect(metadata.alternates).toEqual({
    canonical: expectedCanonical,
    languages: { en: "/en/new-slug", pl: "/pl/new-slug" },
  });
});

test("editor updates render nested editable blocks with the original story name", async () => {
  // Given
  await renderPage(props());
  const content = {
    component: "page",
    _uid: "page",
    body: [
      {
        component: "profile_intro",
        _uid: "intro",
        name: "Updated",
        _editable: '<!--#storyblok#{"id":456,"uid":"intro"}-->',
      },
    ],
  };

  // When
  const result = await mocks.update({ id: 456, content });
  const html = await new Response(await renderToReadableStream(result)).text();

  // Then
  expect(result).toMatchObject({ props: { storyName: "Test story" } });
  expect(html).toContain("Updated");
  expect(html).toContain('data-blok-uid="456-intro"');
});

test("the preview action rejects updates to a different story", async () => {
  // Given
  await renderPage(props());
  const content = { component: "page", _uid: "page" };

  // When
  const update = mocks.update({ id: 789, content });

  // Then
  await expect(update).rejects.toThrow("Invalid preview request");
});

test("the preview action rejects site settings as the root block", async () => {
  // Given
  await renderPage(props());
  const content = { component: "site_settings", _uid: "page" };

  // When
  const update = mocks.update({ id: 456, content });

  // Then
  await expect(update).rejects.toThrow("Unsupported preview");
});

test("the preview action rejects updates in public mode", async () => {
  // Given
  await renderPage(props());
  const content = { component: "page", _uid: "page" };
  mocks.preview = false;

  // When
  const update = mocks.update({ id: 456, content });

  // Then
  await expect(update).rejects.toThrow("Invalid preview request");
});
