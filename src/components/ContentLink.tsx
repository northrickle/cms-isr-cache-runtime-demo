import type { ReactNode } from "react";
import { safeHref } from "@/lib/storyblok/content";
import LinkDisabledInPreview from "./LinkDisabledInPreview";

export function TextLink({
  href,
  children,
  target,
}: {
  href?: string;
  children: ReactNode;
  target?: string;
}) {
  const destination = href && safeHref(href);
  if (!destination) return children;

  return (
    <LinkDisabledInPreview
      href={destination}
      target={target}
      inactiveClassName=""
      className="text-inline-link underline focus-visible:outline-2 focus-visible:outline-offset-3"
    >
      {children}
    </LinkDisabledInPreview>
  );
}
