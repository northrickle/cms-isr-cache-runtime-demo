import { getTranslations } from "next-intl/server";
import { storyblokEditable } from "@storyblok/react";
import type { BlokProps, LegalPageBlok } from "@/types/storyblok";
import { TextLink } from "./ContentLink";
import RichText from "./RichText";

export default async function LegalPage({ block }: BlokProps<LegalPageBlok>) {
  const t = await getTranslations("Site");
  const date = block.last_updated?.split(" ")[0];

  return (
    <main
      {...storyblokEditable(block)}
      id="main-content"
      tabIndex={-1}
      className="max-w-reading px-inset pt-page-top pb-section wrap-anywhere"
    >
      <p className="mb-6 text-sm">
        <TextLink href="/">
          <span aria-hidden="true">← </span>
          {t("home")}
        </TextLink>
      </p>
      <h1 className="text-4xl font-semibold tracking-tight">{block.title}</h1>
      {date && (
        <p className="mt-4 text-sm text-ink-muted">
          {t("updated")} <time dateTime={date}>{date}</time>
        </p>
      )}
      <div
        className="
          mt-8
          [&_:is(ul,ol)]:ps-6
          [&_h2]:text-2xl [&_h2]:font-semibold
          [&_h3]:text-lg [&_h3]:font-semibold
          [&_ol]:list-decimal
          [&_ul]:list-disc
          [&>div>*+*]:mt-4
        "
      >
        <RichText document={block.body} />
      </div>
    </main>
  );
}
