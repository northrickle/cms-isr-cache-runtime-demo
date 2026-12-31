import { storyblokEditable } from "@storyblok/react";
import type { BlokProps, TextSectionBlok } from "@/types/storyblok";
import RichText from "./RichText";
import SectionHeading from "./SectionHeading";

export default function TextSection({ block }: BlokProps<TextSectionBlok>) {
  return (
    <section {...storyblokEditable(block)}>
      <SectionHeading>{block.heading}</SectionHeading>
      <div className="max-w-[58ch] tracking-[-0.01em] [&_p+p]:mt-4">
        <RichText document={block.body} />
      </div>
    </section>
  );
}
