import { cache } from "react";
import { notFound } from "next/navigation";
import { getDraftStory, getPublishedStory } from "@/lib/storyblok/runtime";
import type { ContentStory } from "@/types/storyblok";

const readPageStory = cache(
  async (
    locale: string,
    storyId: number | undefined,
    ...segments: string[]
  ): Promise<ContentStory> => {
    const language = locale === "en" ? undefined : locale;
    const story =
      storyId === undefined
        ? await getPublishedStory(segments, language)
        : await getDraftStory(storyId, language);
    if (!story) notFound();
    return story;
  },
);

export function getPageStory(identifier: readonly string[] | number, locale = "en") {
  return typeof identifier === "number"
    ? readPageStory(locale, identifier)
    : readPageStory(locale, undefined, ...identifier);
}
