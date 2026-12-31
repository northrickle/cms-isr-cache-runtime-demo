export interface FooterLink {
  id: string;
  label: string;
  href?: string;
  target?: string;
}

export interface FooterColumn {
  id: string;
  title: string;
  links: FooterLink[];
}

export interface SiteFooterData {
  description: string;
  copyright?: string;
  columns: FooterColumn[];
  contactEmail?: string;
  contactPhone?: string;
  legalLinks: FooterLink[];
}
