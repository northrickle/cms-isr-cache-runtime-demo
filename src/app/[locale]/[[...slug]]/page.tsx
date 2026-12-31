import type { BridgeParams, LivePreviewStory } from "@storyblok/react";
import { StoryblokPreview } from "@storyblok/react/rsc";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";

import { routing } from "@/i18n/routing";
import { StoryblokBlock } from "@/lib/storyblok/components";
import { storyblokIsPreview } from "@/lib/storyblok/config";
import { validatePreviewRequest } from "@/lib/storyblok/runtime";
import { storyblokResolveRelations } from "@/lib/storyblok/stories/relations";
import { pageStoryMetadata, siteUrl } from "@/lib/storyblok/stories/metadata";

import { getPageStory } from "./page-story-adapter";

// Missing stories intentionally short-circuit rendering with notFound().
export const instant = false;

interface PageProps {
  params: Promise<{ locale: string; slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function getPageStoryIdentifier({
  params,
  searchParams,
}: PageProps): Promise<readonly string[] | number> {
  if (!storyblokIsPreview) {
    return (await params).slug ?? [];
  }

  const preview = validatePreviewRequest(await searchParams);
  if (!preview) throw new Error("Invalid preview request.");
  return preview.storyId;
}

async function getLocale({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const locale = await getLocale(props);
  const identifier = await getPageStoryIdentifier(props);
  const story = await getPageStory(identifier, locale);
  return pageStoryMetadata(story, {
    locale,
    preview: storyblokIsPreview,
    baseUrl: siteUrl(process.env.SITE_URL),
  });
}

export function generateStaticParams() {
  return [{ slug: [] }];
}

async function PreviewPage(props: PageProps) {
  const locale = await getLocale(props);
  const identifier = await getPageStoryIdentifier(props);
  const story = await getPageStory(identifier, locale);

  const searchParams = await props.searchParams;
  const storyName = story.name;

  async function renderContent(update: LivePreviewStory) {
    "use server";

    const preview = storyblokIsPreview && validatePreviewRequest(searchParams);
    if (!preview || preview.storyId !== update.id) throw new Error("Invalid preview request.");

    const block = update.content;
    if (block?.component !== "page" && block?.component !== "legal_page") {
      throw new Error("Unsupported preview content.");
    }
    return (
      <StoryblokBlock
        block={block}
        storyName={typeof update.name === "string" ? update.name : storyName}
      />
    );
  }

  return (
    <StoryblokPreview
      story={story}
      renderContent={renderContent}
      bridgeOptions={{
        preventClicks: true,
        // Bridge forwards the CDN link mode, which its type union omits.
        resolveLinks: "link" as BridgeParams["resolveLinks"],
        resolveRelations: storyblokResolveRelations,
      }}
    />
  );
}

export default async function Page(props: PageProps) {
  if (storyblokIsPreview) {
    return (
      <Suspense fallback={null}>
        <PreviewPage {...props} />
      </Suspense>
    );
  }

  const locale = await getLocale(props);
  if ((await props.params).slug?.join("/") === "home") permanentRedirect(`/${locale}`);

  // Outside Suspense: unknown paths must produce a complete ISR entry on first visit.
  const identifier = await getPageStoryIdentifier(props);
  const story = await getPageStory(identifier, locale);
  return <StoryblokBlock block={story.content} storyName={story.name} />;
}
