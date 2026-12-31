import "server-only";

export { storyblokIsPreview } from "./mode";

export const storyblokDeliveryApiToken = process.env.STORYBLOK_DELIVERY_API_TOKEN ?? "";
export const storyblokSpaceId = process.env.STORYBLOK_SPACE_ID ?? "";
export const storyblokRegion = "eu";
