import { storyblokEditable } from "@storyblok/react";
import { linkHref } from "@/lib/storyblok/content";
import type { LinkItemBlok } from "@/types/storyblok";
import { TextLink } from "./ContentLink";

export default function LinkItems({ links }: { links?: LinkItemBlok[] }) {
  if (!links?.length) return null;

  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-2" role="list">
      {links.map((item, index) => {
        const href = linkHref(item.link);

        return (
          <li key={item._uid} {...storyblokEditable(item)} className="wrap-anywhere">
            {index > 0 && (
              <span aria-hidden="true" className="mr-3 text-ink-muted">
                ·
              </span>
            )}
            <TextLink href={href} target={item.link?.target}>
              {item.label}
              {href && /^https?:/.test(href) && <span aria-hidden="true"> →</span>}
            </TextLink>
          </li>
        );
      })}
    </ul>
  );
}
