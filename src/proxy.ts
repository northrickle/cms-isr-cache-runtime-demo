import type { NextRequest } from "next/server";

import { storyblokIsPreview } from "@/lib/storyblok/config";

import { handleCacheEndpoint } from "./proxy/cache-endpoint";
import { handlePreviewRequest } from "./proxy/preview-request";
import { handlePublicRequest } from "./proxy/public-request";

const cacheEndpoints = new Set(["/api/cache/revalidate-storyblok", "/api/cache/revalidate-all"]);

export function proxy(request: NextRequest) {
  if (cacheEndpoints.has(request.nextUrl.pathname)) return handleCacheEndpoint();

  return storyblokIsPreview ? handlePreviewRequest(request) : handlePublicRequest(request);
}

export const config = {
  matcher: "/((?!_next/static(?:/|$)|_next/image$|favicon\\.ico$).*)",
};
