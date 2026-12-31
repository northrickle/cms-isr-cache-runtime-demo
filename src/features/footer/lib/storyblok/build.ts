import { linkHref } from "@/lib/storyblok/content";
import type { NavigationItemBlok, SiteSettingsBlok } from "@/types/storyblok";
import type { FooterLink, SiteFooterData } from "@/features/footer/types";

function buildLinks(bloks: NavigationItemBlok[] = []): FooterLink[] {
  return bloks.flatMap((blok) => {
    const label = blok.label?.trim();
    if (!label) return [];

    return [{ id: blok._uid, label, href: linkHref(blok.link), target: blok.link?.target }];
  });
}

export function buildSiteFooter(settings?: SiteSettingsBlok | null): SiteFooterData {
  return {
    description: settings?.footer_description?.trim() ?? "",
    copyright: settings?.footer_copyright?.trim() || undefined,
    columns: (settings?.footer_columns ?? []).flatMap((blok) => {
      const title = blok.heading?.trim();
      if (!title) return [];

      return [{ id: blok._uid, title, links: buildLinks(blok.links) }];
    }),
    contactEmail: settings?.contact_email?.trim() || undefined,
    contactPhone: settings?.contact_phone?.trim() || undefined,
    legalLinks: buildLinks(settings?.legal_links),
  };
}
