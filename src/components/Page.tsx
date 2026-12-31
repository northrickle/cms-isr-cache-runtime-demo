import { storyblokEditable } from "@storyblok/react";
import BlokBody from "@/components/BlokBody";
import type { BlokProps, PageBlok } from "@/types/storyblok";

export default function Page({ block, storyName }: BlokProps<PageBlok>) {
  return (
    <main
      {...storyblokEditable(block)}
      id="main-content"
      tabIndex={-1}
      className="
        max-w-reading px-inset pt-page-top pb-section wrap-anywhere
        [&>section+section]:mt-section
      "
    >
      <BlokBody blocks={block.body} storyName={storyName} />
    </main>
  );
}
