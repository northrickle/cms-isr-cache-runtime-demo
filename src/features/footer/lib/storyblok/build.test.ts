import { expect, test } from "vitest";
import type { NavigationItemBlok, SiteSettingsBlok } from "@/types/storyblok";
import { buildSiteFooter } from "./build";

function item(id: string, fields: Partial<NavigationItemBlok> = {}): NavigationItemBlok {
  return { _uid: id, component: "navigation_item", label: id, ...fields };
}

function settings(fields: Partial<SiteSettingsBlok> = {}): SiteSettingsBlok {
  return { _uid: "settings", component: "site_settings", ...fields };
}

test("preserves column and link order, independent labels and resolved destinations", () => {
  // Given
  const siteSettings = settings({
    footer_description: "  Support and resources.  ",
    footer_columns: [
      {
        _uid: "individual",
        component: "footer_column",
        heading: " For individuals ",
        links: [
          item("consultation", {
            label: " Consultations ",
            link: {
              linktype: "story",
              cached_url: "old-slug",
              story: { full_slug: "consultations" },
            },
            children: [item("not-in-footer")],
          }),
          item("external", {
            link: { linktype: "url", url: "https://example.com", target: "_blank" },
          }),
        ],
      },
      { _uid: "contact", component: "footer_column", heading: "Contact", links: [] },
    ],
    contact_email: " contact@example.com ",
    contact_phone: " +1 202 555 0123 ",
    legal_links: [item("privacy", { link: { linktype: "url", url: "/privacy-policy" } })],
  });

  // When
  const footer = buildSiteFooter(siteSettings);

  // Then
  expect(footer.description).toBe("Support and resources.");
  expect(footer.columns.map(({ id, title }) => ({ id, title }))).toEqual([
    { id: "individual", title: "For individuals" },
    { id: "contact", title: "Contact" },
  ]);
  expect(footer.columns[0].links).toEqual([
    { id: "consultation", label: "Consultations", href: "/consultations", target: undefined },
    { id: "external", label: "external", href: "https://example.com", target: "_blank" },
  ]);
  expect(footer.contactEmail).toBe("contact@example.com");
  expect(footer.contactPhone).toBe("+1 202 555 0123");
  expect(footer.legalLinks[0].href).toBe("/privacy-policy");
});

test("retains unresolved and unsafe destinations as labels and omits unfinished entries", () => {
  // Given
  const siteSettings = settings({
    footer_columns: [
      { _uid: "untitled", component: "footer_column", heading: " " },
      {
        _uid: "contact",
        component: "footer_column",
        heading: "Contact",
        links: [
          item("blank", { label: " " }),
          item("missing", { link: { linktype: "story", cached_url: "old-slug" } }),
          item("unsafe", { link: { linktype: "url", url: "javascript:alert(1)" } }),
        ],
      },
    ],
    legal_links: [item("blank", { label: " " }), item("regulations")],
  });

  // When
  const footer = buildSiteFooter(siteSettings);

  // Then
  expect(footer.columns).toHaveLength(1);
  expect(footer.columns[0].links.map(({ label, href }) => ({ label, href }))).toEqual([
    { label: "missing", href: undefined },
    { label: "unsafe", href: undefined },
  ]);
  expect(footer.legalLinks.map(({ label }) => label)).toEqual(["regulations"]);
});

test("missing settings and blank contact details do not introduce placeholder content", () => {
  // Given
  const blankSettings = settings({
    contact_email: " ",
    contact_phone: " ",
    footer_description: " ",
  });

  // When
  const withoutSettings = buildSiteFooter();
  const withNullSettings = buildSiteFooter(null);
  const withBlankSettings = buildSiteFooter(blankSettings);

  // Then
  const emptyFooter = {
    description: "",
    columns: [],
    contactEmail: undefined,
    contactPhone: undefined,
    legalLinks: [],
  };

  expect(withoutSettings).toEqual(emptyFooter);
  expect(withNullSettings).toEqual(emptyFooter);
  expect(withBlankSettings).toEqual(emptyFooter);
});

test("uses the editor's copyright text and omits blank values", () => {
  // Given
  const withCopyright = settings({ footer_copyright: " © Example " });
  const withBlankCopyright = settings({ footer_copyright: " " });

  // When
  const footer = buildSiteFooter(withCopyright);
  const blankFooter = buildSiteFooter(withBlankCopyright);

  // Then
  expect(footer.copyright).toBe("© Example");
  expect(blankFooter.copyright).toBeUndefined();
});
