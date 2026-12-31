import { NextResponse } from "next/server";

import { storyblokIsPreview } from "@/lib/storyblok/config";

export function handleCacheEndpoint() {
  // Each Route Handler authenticates independently, for every hostname.
  if (!storyblokIsPreview) return NextResponse.next();

  console.warn("[Cache endpoint] rejected", { reason: "preview-mode" });
  return NextResponse.json(
    { result: "Forbidden" },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}
