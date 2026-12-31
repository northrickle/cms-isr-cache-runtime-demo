import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { linkHref, localizedStoryPath } from "@/lib/storyblok/content";
import type { ContentStory } from "@/types/storyblok";

export function siteUrl(value?: string): URL | undefined {
  if (!value?.trim()) return undefined;
  const url = new URL(value.trim());
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error(
      "SITE_URL must be an absolute HTTP(S) URL without credentials, query or fragment.",
    );
  }
  return url;
}

export function storyMetadata(story: ContentStory, baseUrl?: URL): Metadata {
  const content = story.content;
  const seo = content.component === "page" ? content.seo?.[0] : undefined;
  const title = seo?.title || content.meta_title || content.title || story.name;
  const description = seo?.description || content.meta_description;
  const href = linkHref(seo?.canonical);
  const canonical =
    href &&
    (/^https?:\/\//i.test(href)
      ? href
      : href.startsWith("/") && baseUrl
        ? new URL(href, baseUrl).href
        : undefined);
  const image = seo?.og_image?.filename;
  return {
    ...(baseUrl && { metadataBase: baseUrl }),
    title,
    ...(description && { description }),
    openGraph: {
      title: seo?.og_title || title,
      ...(seo?.og_description || description
        ? { description: seo?.og_description || description }
        : {}),
      ...(image && { images: [{ url: image, alt: seo?.og_image?.alt || "" }] }),
    },
    ...(typeof seo?.noindex === "boolean" && { robots: { index: !seo.noindex } }),
    ...(canonical && { alternates: { canonical } }),
  };
}

export function pageStoryMetadata(
  story: ContentStory,
  { locale, preview, baseUrl }: { locale: string; preview: boolean; baseUrl?: URL },
): Metadata {
  const metadata = storyMetadata(story, baseUrl);
  if (preview) return metadata;

  const path = (language: string) => localizedStoryPath(story.full_slug, language);
  const noindex = story.content.component === "page" && story.content.seo?.[0]?.noindex === true;
  return {
    ...metadata,
    alternates: {
      canonical: metadata.alternates?.canonical ?? path(locale),
      ...(!noindex && {
        languages: Object.fromEntries(
          routing.locales.map((language) => [language, path(language)]),
        ),
      }),
    },
  };
}
