import { defineStoryblokBlocks } from "@storyblok/react";
import LegalPage from "@/components/LegalPage";
import Page from "@/components/Page";

export const { StoryblokBlock } = defineStoryblokBlocks<{ storyName?: string }>(() => ({
  components: {
    legal_page: LegalPage,
    page: Page,
  },
}));
