import type { Asset, Multilink } from "@/types/storyblok";

export function storyPath(slug: string): string {
  const path = slug.replace(/^\/+|\/+$/g, "");
  return path === "home" ? "/" : `/${path}`;
}

export function localizedStoryPath(slug: string, locale: string): string {
  const path = storyPath(slug);
  return `/${locale}${path === "/" ? "" : path}`;
}

// Only navigable protocols are accepted, including links embedded in rich text.
export function safeHref(value: string): string | undefined {
  const href = value.trim();
  if (!href || /[\u0000-\u0020\u007f]/.test(href)) return undefined;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href;
  if (/^[/#?]/.test(href) && !href.startsWith("//") && !href.includes("\\")) return href;
  return undefined;
}

export function linkHref(link?: Multilink): string | undefined {
  if (!link) return undefined;
  let href: string | undefined;
  if (link.linktype === "story") {
    const slug = link.story?.full_slug;
    if (!slug?.trim()) return undefined;
    href = storyPath(slug);
  } else if (link.linktype === "email") {
    const email = link.email || link.url;
    href = email ? `mailto:${email.replace(/^mailto:/i, "")}` : undefined;
  } else {
    href = link.url;
  }
  if (!href) return undefined;
  if (link.anchor) href = `${href.split("#")[0]}#${encodeURIComponent(link.anchor)}`;
  return safeHref(href);
}

export function linkLabel(link?: Multilink): string | undefined {
  if (!linkHref(link)) return undefined;
  return link?.story?.name || link?.email || link?.url || link?.cached_url || "Przejdź";
}

export function assetDimensions(asset: Asset): { width: number; height: number } | undefined {
  const dimensions = asset.filename?.match(/\/(\d+)x(\d+)\//);
  const width = Number(asset.meta_data?.width || dimensions?.[1]);
  const height = Number(asset.meta_data?.height || dimensions?.[2]);
  return width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height)
    ? { width, height }
    : undefined;
}
