import type { Metadata } from "next";
import { Suspense } from "react";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import SiteFooter from "@/features/footer/components/SiteFooter";
import PreviewProvider from "@/components/PreviewProvider";
import { storyblokIsPreview } from "@/lib/storyblok/config";
import { routing } from "@/i18n/routing";
import SiteTools from "@/components/SiteTools";
import GlobalErrorProbe from "../GlobalErrorProbe";
import "../globals.css";

export const metadata: Metadata = {
  title: process.env.SITE_TITLE || "Personal website",
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Site" });
  const toolLabels = { language: t("language"), light: t("light"), dark: t("dark") };
  return (
    <html lang={locale}>
      <body>
        <div className="site-background" aria-hidden="true" />
        {/* Remove the probe and its layout integration after verifying the global error page. */}
        <GlobalErrorProbe />
        <NextIntlClientProvider locale={locale} messages={null}>
          <PreviewProvider isPreview={storyblokIsPreview} locale={locale}>
            <a
              href="#main-content"
              className="
                sr-only
                focus:not-sr-only focus:fixed focus:top-inset focus:left-inset focus:z-50
                focus:bg-paper focus:p-3
                focus-visible:outline-2 focus-visible:outline-offset-3
              "
            >
              {t("skip")}
            </a>
            <div className="absolute top-4 right-inset z-10 hidden md:block">
              <SiteTools locale={locale} labels={toolLabels} showLanguages={!storyblokIsPreview} />
            </div>
            {children}
            <div className="px-inset pb-4 md:hidden">
              <SiteTools
                locale={locale}
                labels={toolLabels}
                showLanguages={!storyblokIsPreview}
                themeFirst
              />
            </div>
            <Suspense fallback={null}>
              <SiteFooter locale={locale} navigationLabel={t("footer")} />
            </Suspense>
          </PreviewProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
