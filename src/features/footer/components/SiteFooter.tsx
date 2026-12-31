import LinkItems from "@/components/LinkItems";
import NavigationLinks from "@/components/NavigationLinks";
import { getSiteFooter } from "@/features/footer/lib/storyblok/get";

export default async function SiteFooter({
  locale,
  navigationLabel,
}: {
  locale: string;
  navigationLabel: string;
}) {
  const footer = await getSiteFooter(locale);
  if (footer.footerLinks) {
    return (
      <footer
        className="
          flex max-w-reading flex-wrap gap-x-4 gap-y-2 px-inset pb-8 font-mono text-xs
          text-ink-muted
        "
      >
        {footer.copyright && <span>{footer.copyright}</span>}
        <LinkItems links={footer.footerLinks} />
      </footer>
    );
  }

  const links = [...footer.columns.flatMap((column) => column.links), ...footer.legalLinks];

  if (footer.contactEmail) {
    links.push({ id: "email", label: footer.contactEmail, href: `mailto:${footer.contactEmail}` });
  }
  if (footer.contactPhone) {
    const phone = footer.contactPhone.replace(/[^\d+]/g, "");
    links.push({ id: "phone", label: footer.contactPhone, href: `tel:${phone}` });
  }
  if (!links.length && !footer.description) return null;

  return (
    <footer className="mx-auto max-w-reading px-inset pb-inset">
      {footer.description && <p>{footer.description}</p>}
      {links.length > 0 && (
        <nav aria-label={navigationLabel}>
          <NavigationLinks links={links} />
        </nav>
      )}
    </footer>
  );
}
