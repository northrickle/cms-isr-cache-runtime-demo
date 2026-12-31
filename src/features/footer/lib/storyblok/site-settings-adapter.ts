import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { getDraftSiteSettings, getPublishedSiteSettings } from "@/lib/storyblok/runtime";
import { storyblokIsPreview } from "@/lib/storyblok/config";

export const getSiteSettings = cache(async (locale = "en") => {
  const language = locale === "en" ? undefined : locale;
  if (storyblokIsPreview) {
    // Fetch current draft data at request time, never during prerendering.
    await connection();
    return getDraftSiteSettings("site_settings", language);
  }
  return getPublishedSiteSettings("site_settings", language);
});
