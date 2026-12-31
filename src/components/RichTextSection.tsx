import { storyblokEditable } from "@storyblok/react";
import type { BlokProps, RichTextSectionBlok } from "@/types/storyblok";
import RichText from "./RichText";

export default function RichTextSection({ block }: BlokProps<RichTextSectionBlok>) {
  return (
    <section
      {...storyblokEditable(block)}
      lang={block.language}
      className="
        [&_:is(h1,h2,h3)]:font-bold
        [&_:is(ul,ol)]:ps-6
        [&_h1]:text-[2rem]/tight
        [&_h2]:text-2xl/tight
        [&_h3]:text-lg/tight
        [&_ol]:list-decimal
        [&_ul]:list-disc
        [&>div>*+*]:mt-inset
      "
    >
      <RichText document={block.content} />
    </section>
  );
}
