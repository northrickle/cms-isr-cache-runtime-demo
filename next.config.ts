import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

import { httpsUrl } from "./src/lib/https-url";

const nextConfig: NextConfig = {
  env: {
    ERROR_PAGE_PRIVACY_POLICY_URL: httpsUrl(process.env.PRIVACY_POLICY_URL) ?? "",
  },
  cacheComponents: true,
  partialPrefetching: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "a.storyblok.com", pathname: "/f/**" }],
  },
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  allowedDevOrigins: process.env.DEV_ALLOWED_ORIGINS?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};

export default createNextIntlPlugin()(nextConfig);
