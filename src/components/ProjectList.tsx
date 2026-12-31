import { storyblokEditable } from "@storyblok/react";
import { linkHref } from "@/lib/storyblok/content";
import type { BlokProps, ProjectListBlok } from "@/types/storyblok";
import SectionHeading from "./SectionHeading";
import { TextLink } from "./ContentLink";

export default function ProjectList({ block }: BlokProps<ProjectListBlok>) {
  return (
    <section {...storyblokEditable(block)}>
      <SectionHeading>{block.heading}</SectionHeading>
      <ol className="space-y-5" role="list">
        {block.items?.map((item, index) => {
          const href = linkHref(item.link);

          return (
            <li
              key={item._uid}
              {...storyblokEditable(item)}
              className="grid grid-cols-[2ch_1fr] items-baseline gap-4"
            >
              <span aria-hidden="true" className="font-mono text-xs text-ink-muted tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p>
                <span className="font-semibold">
                  <TextLink href={href} target={item.link?.target}>
                    {item.title}
                    {href && <span aria-hidden="true"> →</span>}
                  </TextLink>
                </span>
                {" — "}
                <span className="text-ink-muted">{item.description}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
