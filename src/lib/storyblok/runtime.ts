import "server-only";
import { createStoryblokRuntime } from "cms-isr-cache-runtime";
import type { ContentStory, SiteSettingsBlok } from "@/types/storyblok";
import {
  storyblokDeliveryApiToken,
  storyblokIsPreview,
  storyblokRegion,
  storyblokSpaceId,
} from "./config";
import { storyblokResolveRelations } from "./stories/relations";

async function readCachedStory(slug: string, language?: string): Promise<ContentStory | null> {
  "use cache";
  return runtime.readStoryForCache(slug, language);
}

async function readCachedSiteSettings(
  slug: string,
  language?: string,
): Promise<SiteSettingsBlok | null> {
  "use cache";
  return runtime.readSiteSettingsForCache(slug, language);
}

const runtime = createStoryblokRuntime<ContentStory, SiteSettingsBlok>({
  spaceId: storyblokSpaceId,
  accessToken: storyblokDeliveryApiToken,
  region: storyblokRegion,
  preview: storyblokIsPreview,
  resolveRelations: storyblokResolveRelations,
  siteSettingsComponent: "site_settings",
  readCachedStory,
  readCachedSiteSettings,
});

export const {
  getPublishedStory,
  getDraftStory,
  validatePreviewRequest,
  getDraftSiteSettings,
  readSitemapForCache,
  getPublishedSiteSettings,
  createWebhookHandler,
  createAdminHandler,
  spaceChangeTag,
} = runtime;
