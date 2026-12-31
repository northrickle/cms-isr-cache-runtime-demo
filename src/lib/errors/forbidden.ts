import { type NextRequest, NextResponse } from "next/server";
import { httpsUrl } from "@/lib/https-url";
import { privacyPolicyLabels } from "./privacy-policy";

export function forbidden(request: NextRequest) {
  const { headers, nextUrl } = request;
  const isHtmlPage =
    headers.get("accept")?.includes("text/html") &&
    !headers.has("rsc") &&
    !headers.has("next-action") &&
    !nextUrl.pathname.startsWith("/api/") &&
    nextUrl.pathname !== "/api" &&
    !nextUrl.pathname.startsWith("/_next/");

  if (!isHtmlPage) return new NextResponse("Forbidden", { status: 403 });

  const policyUrl = httpsUrl(process.env.PRIVACY_POLICY_URL);
  const escapedUrl = policyUrl?.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const policy = escapedUrl
    ? `<p><a href="${escapedUrl}" target="_blank" rel="noopener noreferrer">${privacyPolicyLabels.pl} / <span lang="en">${privacyPolicyLabels.en}</span></a></p>`
    : "";
  const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Brak dostępu</title></head><body><main><h1>Brak dostępu</h1>${policy}</main></body></html>`;

  return new NextResponse(html, {
    status: 403,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
