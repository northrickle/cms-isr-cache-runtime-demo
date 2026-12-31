import { createWebhookHandler } from "@/lib/storyblok/runtime";
import {
  storyblokWebhookRevalidationToken,
  storyblokWebhookEdgeSecret,
} from "@/lib/storyblok/cache/revalidation-config";

export const POST = createWebhookHandler({
  webhookToken: storyblokWebhookRevalidationToken,
  edgeSecret: storyblokWebhookEdgeSecret,
  allowedIps: process.env.STORYBLOK_WEBHOOK_ALLOWED_IPS,
});
