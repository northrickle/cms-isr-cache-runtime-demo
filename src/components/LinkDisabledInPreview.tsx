"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { useIsPreview, useSiteLocale } from "./PreviewProvider";

type LinkDisabledInPreviewProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  href?: string;
  inactiveClassName?: string;
};

/** Render a non-interactive label when navigation is disabled or the destination is missing. */
export default function LinkDisabledInPreview({
  href,
  className,
  inactiveClassName = className,
  children,
  target,
  rel,
  ...props
}: LinkDisabledInPreviewProps) {
  const isPreview = useIsPreview();
  const locale = useSiteLocale();
  if (isPreview || !href) return <span className={inactiveClassName}>{children}</span>;

  const linkProps = {
    ...props,
    className,
    target,
    rel: target === "_blank" ? [rel, "noopener", "noreferrer"].filter(Boolean).join(" ") : rel,
  };

  const localizedHref =
    locale && /^\/(?!\/|(?:en|pl)(?:[/?#]|$))/.test(href)
      ? `/${locale}${href === "/" ? "" : href}`
      : href;

  return href.startsWith("/") && !href.startsWith("//") ? (
    <Link href={localizedHref} {...linkProps}>
      {children}
    </Link>
  ) : (
    <a href={href} {...linkProps}>
      {children}
    </a>
  );
}
