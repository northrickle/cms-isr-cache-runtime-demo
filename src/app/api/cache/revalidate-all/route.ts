import { createAdminHandler } from "@/lib/storyblok/runtime";
import { adminRevalidationToken } from "@/lib/storyblok/cache/revalidation-config";

export const POST = createAdminHandler({ adminToken: adminRevalidationToken });
