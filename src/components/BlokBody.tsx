import { defineStoryblokBlocks } from "@storyblok/react";
import ContactSection from "@/components/ContactSection";
import ProfileIntro from "@/components/ProfileIntro";
import ProjectList from "@/components/ProjectList";
import TextSection from "@/components/TextSection";
import ImageBlock from "@/components/ImageBlock";
import RichTextSection from "@/components/RichTextSection";
import type { SectionBlok } from "@/types/storyblok";

const { StoryblokBlock } = defineStoryblokBlocks<{ storyName?: string }>(() => ({
  components: {
    contact_section: ContactSection,
    profile_intro: ProfileIntro,
    project_list: ProjectList,
    text_section: TextSection,
    image: ImageBlock,
    rich_text_section: RichTextSection,
  },
}));

export default function BlokBody({
  blocks,
  storyName,
}: {
  blocks?: SectionBlok[];
  storyName?: string;
}) {
  return blocks?.map((block) => (
    <StoryblokBlock key={block._uid} block={block} storyName={storyName} />
  ));
}
