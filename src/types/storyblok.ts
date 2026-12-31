import type { Story, StoryblokBlockData, StoryblokRichTextDoc } from "@storyblok/react";

type RichTextDocument = NonNullable<StoryblokRichTextDoc>;

// Asset and Multilink describe only the Storyblok fields used by this app.
// Keep these local instead of adding @storyblok/schema as a dependency;
// update them when the API fields consumed by the app change.
export interface Asset {
  filename?: string;
  alt?: string | null;
  title?: string | null;
  meta_data?: { width?: number; height?: number };
}

export interface Multilink {
  id?: string;
  uuid?: string;
  linktype?: "story" | "url" | "email" | "asset";
  url?: string;
  email?: string;
  cached_url?: string;
  anchor?: string;
  target?: string;
  story?: { id?: number; uuid?: string; name?: string; full_slug?: string; url?: string };
}

export interface BlokProps<T extends StoryblokBlockData> {
  block: T;
  storyName?: string;
}

export interface SeoBlok extends StoryblokBlockData {
  component: "seo";
  title?: string;
  description?: string;
  og_title?: string;
  og_description?: string;
  og_image?: Asset;
  noindex?: boolean;
  canonical?: Multilink;
}

export interface NavigationItemBlok extends StoryblokBlockData {
  _uid: string;
  component: "navigation_item";
  label?: string;
  link?: Multilink;
  children?: NavigationItemBlok[];
}

export interface FooterColumnBlok extends StoryblokBlockData {
  _uid: string;
  component: "footer_column";
  heading?: string;
  links?: NavigationItemBlok[];
}

export interface SiteSettingsBlok extends StoryblokBlockData {
  component: "site_settings";
  main_navigation?: NavigationItemBlok[];
  footer_description?: string;
  footer_copyright?: string;
  footer_columns?: FooterColumnBlok[];
  contact_email?: string;
  contact_phone?: string;
  footer_links?: LinkItemBlok[];
  legal_links?: NavigationItemBlok[];
}

export interface PageBlok extends StoryblokBlockData {
  component: "page";
  title?: string;
  meta_title?: string;
  meta_description?: string;
  body?: SectionBlok[];
  seo?: SeoBlok[];
}

export interface ImageBlok extends StoryblokBlockData {
  component: "image";
  image?: Asset;
}

export interface RichTextSectionBlok extends StoryblokBlockData {
  component: "rich_text_section";
  content?: RichTextDocument;
  language?: "pl" | "en";
}

export type SectionBlok =
  | ImageBlok
  | RichTextSectionBlok
  | ProfileIntroBlok
  | TextSectionBlok
  | ProjectListBlok
  | ContactSectionBlok;
export type ContentStory = Story & { content: PageBlok | LegalPageBlok };

export interface ProfileIntroBlok extends StoryblokBlockData {
  component: "profile_intro";
  name: string;
  role: string;
  location: string;
  description: string;
}

export interface TextSectionBlok extends StoryblokBlockData {
  component: "text_section";
  heading: string;
  body?: RichTextDocument;
}

export interface ProjectItemBlok extends StoryblokBlockData {
  component: "project_item";
  title: string;
  description: string;
  link?: Multilink;
}

export interface ProjectListBlok extends StoryblokBlockData {
  component: "project_list";
  heading: string;
  items?: ProjectItemBlok[];
}

export interface LinkItemBlok extends StoryblokBlockData {
  component: "link_item";
  label: string;
  link?: Multilink;
}

export interface ContactSectionBlok extends StoryblokBlockData {
  component: "contact_section";
  heading: string;
  description: string;
  links?: LinkItemBlok[];
}

export interface LegalPageBlok extends StoryblokBlockData {
  component: "legal_page";
  title: string;
  body?: RichTextDocument;
  last_updated?: string;
  meta_title?: string;
  meta_description?: string;
}
