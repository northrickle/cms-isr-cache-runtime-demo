import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { forbidden } from "@/lib/errors/forbidden";

const routeLocale = createMiddleware(routing);

export function handlePublicRequest(request: NextRequest) {
  // Public pages never accept POSTs, including calls to the preview render action.
  if (request.method === "POST") return forbidden(request);
  if (request.nextUrl.pathname === "/sitemap.xml") return NextResponse.next();

  const response = routeLocale(request);
  if (response.headers.has("location") || response.headers.has("set-cookie")) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Netlify-CDN-Cache-Control", "no-store");
  }
  return response;
}
