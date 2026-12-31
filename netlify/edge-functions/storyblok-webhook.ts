import type { Context } from "@netlify/edge-functions";
import { handleEdgeRequest } from "cms-isr-cache-runtime/edge";

export default function handler(request: Request, context: Context): Promise<Response> {
  return handleEdgeRequest(
    request,
    {
      ip: context.ip,
      next: (forwarded) => (forwarded ? context.next(forwarded) : context.next()),
    },
    {
      edgeSecret: Netlify.env.get("STORYBLOK_WEBHOOK_EDGE_SECRET") ?? "",
      allowedIps: Netlify.env.get("STORYBLOK_WEBHOOK_ALLOWED_IPS"),
      preview: Netlify.env.get("STORYBLOK_IS_PREVIEW") === "true",
      adminPath: "/api/cache/revalidate-all",
    },
  );
}
