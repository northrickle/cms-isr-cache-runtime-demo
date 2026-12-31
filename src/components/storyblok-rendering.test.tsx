import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TextLink } from "./ContentLink";
import PreviewProvider from "./PreviewProvider";
import RichText from "./RichText";
import ImageBlock from "./ImageBlock";

function renderContent(content: React.ReactNode, isPreview = false) {
  return renderToStaticMarkup(<PreviewProvider isPreview={isPreview}>{content}</PreviewProvider>);
}

test.each(["#sekcja", "?filtr=aktywny"])("text links preserve relative href %s", (href) => {
  // Given
  const link = <TextLink href={href}>Continue</TextLink>;

  // When
  const html = renderContent(link);

  // Then
  expect(html).toContain(`href="${href}"`);
});

test("rich text preserves formatting, escapes text and filters unsafe links", () => {
  // Given
  const richText = (
    <RichText
      document={{
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "<script>text</script>", marks: [{ type: "bold" }] },
              { type: "hard_break" },
              {
                type: "text",
                text: "Safe",
                marks: [
                  {
                    type: "link",
                    attrs: {
                      href: "https://example.com",
                      linktype: "url",
                      target: "_blank",
                      uuid: null,
                      anchor: null,
                    },
                  },
                ],
              },
              {
                type: "text",
                text: "Unsafe",
                marks: [
                  {
                    type: "link",
                    attrs: {
                      href: "javascript:alert(1)",
                      linktype: "url",
                      target: null,
                      uuid: null,
                      anchor: null,
                    },
                  },
                ],
              },
              {
                type: "text",
                text: "E-mail",
                marks: [
                  {
                    type: "link",
                    attrs: {
                      href: "contact@example.com",
                      linktype: "email",
                      target: null,
                      uuid: null,
                      anchor: null,
                    },
                  },
                ],
              },
              {
                type: "text",
                text: "Story",
                marks: [
                  {
                    type: "link",
                    attrs: {
                      href: "home",
                      linktype: "story",
                      ...{ story: { full_slug: "home" } },
                      target: null,
                      uuid: null,
                      anchor: "contact",
                    },
                  },
                ],
              },
            ],
          },
          {
            type: "bullet_list",
            content: [
              {
                type: "list_item",
                content: [{ type: "paragraph", content: [{ type: "text", text: "Item" }] }],
              },
            ],
          },
        ],
      }}
    />
  );

  // When
  const html = renderContent(richText);

  // Then
  expect(html).toMatch(/<b>|<strong>/);
  expect(html).toMatch(/&lt;script&gt;/);
  expect(html).toMatch(/<br/);
  expect(html).toMatch(/<ul/);
  expect(html).toMatch(/noopener noreferrer/);
  expect(html).toMatch(/Unsafe/);
  expect(html).toMatch(/href="mailto:contact@example.com"/);
  expect(html).toMatch(/href="\/#contact"/);
  expect(html).not.toMatch(/javascript:|<script>/);
});

test.each([false, true])(
  "rich text handles resolved story links in preview mode %s",
  (isPreview) => {
    // Given
    const attrs = {
      linktype: "story" as const,
      href: "/old-slug",
      uuid: "linked-story",
      anchor: "contact",
      target: null,
      story: { full_slug: "new-slug" },
    };

    // When
    const html = renderContent(
      <RichText
        document={{
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Contact", marks: [{ type: "link", attrs }] }],
            },
          ],
        }}
      />,
      isPreview,
    );

    // Then
    if (isPreview) {
      expect(html).toContain("Contact");
      expect(html).not.toContain("href=");
    } else {
      expect(html).toContain('href="/new-slug#contact"');
    }
    expect(html).not.toMatch(/old-slug/);
  },
);

test("Rich text uses optimized Storyblok images", () => {
  // Given
  const src = "https://a.storyblok.com/f/1/800x600/id/test.jpg";

  // When
  const richText = renderToStaticMarkup(
    <RichText
      document={{
        type: "doc",
        content: [
          {
            type: "image",
            attrs: {
              id: null,
              src,
              alt: "Inline photo",
              title: null,
              source: null,
              copyright: null,
              meta_data: {},
            },
          },
        ],
      }}
    />,
  );

  // Then
  expect(richText).toMatch(/<img[^>]*alt="Inline photo"[^>]*width="800"[^>]*height="600"/);
  expect(richText).toContain("/_next/image?");
});

test("The image block uses optimized Storyblok images", () => {
  // Given
  const src = "https://a.storyblok.com/f/1/800x600/id/test.jpg";

  // When
  const block = renderToStaticMarkup(
    <ImageBlock
      block={{ component: "image", _uid: "image", image: { filename: src, alt: "Block photo" } }}
    />,
  );

  // Then
  expect(block).toMatch(/<img[^>]*alt="Block photo"[^>]*width="800"[^>]*height="600"/);
  expect(block).toContain("/_next/image?");
});

test("missing and empty rich text render no content", () => {
  // Given
  const emptyDocument = { type: "doc" as const, content: [] };

  // When
  const missing = renderContent(<RichText />);
  const empty = renderContent(<RichText document={emptyDocument} />);

  // Then
  expect(missing).toBe("");
  expect(empty).toBe("");
});
