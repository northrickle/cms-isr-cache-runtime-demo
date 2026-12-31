import type { MetadataRoute } from "next";
import { notFound } from "next/navigation";
import { readSitemapForCache } from "@/lib/storyblok/runtime";
import { storyblokIsPreview } from "@/lib/storyblok/config";
import { localizedStoryPath } from "@/lib/storyblok/content";
import { siteUrl } from "@/lib/storyblok/stories/metadata";
import { routing } from "@/i18n/routing";

async function publishedSitemap(baseUrl: string): Promise<MetadataRoute.Sitemap> {
  "use cache";
  return readSitemapForCache({
    baseUrl,
    resolveRelations: false,
    pathsForStory: (story) => {
      const { content, full_slug } = story;
      if (content.component !== "page" && content.component !== "legal_page") return null;
      const seo: unknown = Array.isArray(content.seo) ? content.seo[0] : undefined;
      if (
        content.component === "page" &&
        seo &&
        typeof seo === "object" &&
        "noindex" in seo &&
        seo.noindex
      ) {
        return null;
      }

      return Object.fromEntries(
        routing.locales.map((locale) => [locale, localizedStoryPath(full_slug, locale)]),
      );
    },
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (storyblokIsPreview) notFound();
  const base = siteUrl(process.env.SITE_URL);
  return base ? publishedSitemap(base.href) : [];
}
