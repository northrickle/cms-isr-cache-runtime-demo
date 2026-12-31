import "server-only";
import { storyblokIsPreview } from "@/lib/storyblok/config";

export const storyblokWebhookRevalidationToken = process.env.STORYBLOK_WEBHOOK_REVALIDATION_TOKEN;
export const adminRevalidationToken = process.env.ADMIN_REVALIDATION_TOKEN;
export const storyblokWebhookEdgeSecret = process.env.STORYBLOK_WEBHOOK_EDGE_SECRET;

if (
  !storyblokIsPreview &&
  adminRevalidationToken &&
  [storyblokWebhookRevalidationToken, storyblokWebhookEdgeSecret].includes(adminRevalidationToken)
) {
  throw new Error("The administrative token must differ from the webhook token and Edge secret.");
}
