import { storyblokEditable } from "@storyblok/react";
import type { BlokProps, ContactSectionBlok } from "@/types/storyblok";
import LinkItems from "./LinkItems";
import SectionHeading from "./SectionHeading";

export default function ContactSection({ block }: BlokProps<ContactSectionBlok>) {
  return (
    <section {...storyblokEditable(block)}>
      <SectionHeading>{block.heading}</SectionHeading>
      <p className="mb-4 max-w-[58ch] tracking-[-0.01em]">{block.description}</p>
      <div className="text-sm">
        <LinkItems links={block.links} />
      </div>
    </section>
  );
}
