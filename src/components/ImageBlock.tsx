import { storyblokEditable } from "@storyblok/react";
import type { BlokProps, ImageBlok } from "@/types/storyblok";
import ContentImage from "./ContentImage";

export default function ImageBlock({ block }: BlokProps<ImageBlok>) {
  return (
    <section {...storyblokEditable(block)}>
      <ContentImage asset={block.image} />
    </section>
  );
}
