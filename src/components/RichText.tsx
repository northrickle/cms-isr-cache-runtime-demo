import { StoryblokRichText, type StoryblokRichTextDoc } from "@storyblok/react";
import { linkHref } from "@/lib/storyblok/content";
import ContentImage from "./ContentImage";
import { TextLink } from "./ContentLink";

export default function RichText({ document }: { document?: StoryblokRichTextDoc }) {
  if (!document?.content?.length) return null;
  return (
    <div>
      <StoryblokRichText
        document={document}
        components={{
          link: ({ attrs, children }) => {
            const story = "story" in attrs ? attrs.story : undefined;
            const resolvedStory =
              typeof story === "object" &&
              story !== null &&
              "full_slug" in story &&
              typeof story.full_slug === "string"
                ? { full_slug: story.full_slug }
                : undefined;
            return (
              <TextLink
                href={linkHref({
                  linktype: attrs.linktype ?? "url",
                  url: attrs.href ?? undefined,
                  story: resolvedStory,
                  anchor: attrs.anchor ?? undefined,
                })}
                target={attrs.target ?? undefined}
              >
                {children}
              </TextLink>
            );
          },
          image: ({ attrs }) => (
            <ContentImage asset={{ filename: attrs.src ?? undefined, alt: attrs.alt }} />
          ),
        }}
      />
    </div>
  );
}
