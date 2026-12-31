import "server-only";
import { getSiteSettings } from "./site-settings-adapter";
import { buildSiteFooter } from "./build";

export async function getSiteFooter(locale: string) {
  const settings = await getSiteSettings(locale);
  return { ...buildSiteFooter(settings), footerLinks: settings?.footer_links };
}
