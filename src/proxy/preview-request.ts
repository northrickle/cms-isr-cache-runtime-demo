import { NextResponse, type NextRequest } from "next/server";
import type { EditorLanguage } from "cms-isr-cache-runtime";

import { routing } from "@/i18n/routing";
import { forbidden } from "@/lib/errors/forbidden";
import { validatePreviewRequest } from "@/lib/storyblok/runtime";

function localeForEditorLanguage(language?: EditorLanguage) {
  switch (language?.kind) {
    case "default":
      return routing.defaultLocale;
    case "code":
      return routing.locales.find((locale) => locale === language.code);
    case "id":
      return language.id === process.env.STORYBLOK_EDITOR_PL_LANGUAGE_ID ? "pl" : undefined;
  }
}

function getPreviewRedirect(request: NextRequest, editorLanguage?: EditorLanguage) {
  if (request.method !== "GET" && request.method !== "HEAD") return;

  const url = request.nextUrl.clone();
  const prefix = url.pathname.split("/")[1];
  const pathLocale = routing.locales.find((locale) => locale === prefix);
  const locale = localeForEditorLanguage(editorLanguage) ?? pathLocale ?? routing.defaultLocale;
  if (prefix === locale) return;

  const path = pathLocale ? url.pathname.slice(prefix.length + 1) : url.pathname;
  url.pathname = `/${locale}${path === "/" ? "" : path}`;
  return NextResponse.redirect(url, 307);
}

export function handlePreviewRequest(request: NextRequest) {
  const preview = validatePreviewRequest(request.nextUrl.searchParams);
  const response = preview
    ? (getPreviewRedirect(request, preview.editorLanguage) ?? NextResponse.next())
    : forbidden(request);

  response.headers.set("Content-Security-Policy", "frame-ancestors https://app.storyblok.com");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Netlify-CDN-Cache-Control", "no-store");
  return response;
}
