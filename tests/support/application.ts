import { cp, mkdir, mkdtemp } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(fileURLToPath(new URL("../../", import.meta.url)));
export function createBaseEnv(fixturePort: number) {
  return {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: "1",
    PRIVACY_POLICY_URL: "https://example.com/privacy",
    SITE_URL: "https://example.com",
    STORYBLOK_IS_PREVIEW: "false",
    STORYBLOK_SPACE_ID: "123",
    STORYBLOK_DELIVERY_API_TOKEN: "fixture-delivery-token",
    STORYBLOK_WEBHOOK_REVALIDATION_TOKEN: "a".repeat(64),
    ADMIN_REVALIDATION_TOKEN: "b".repeat(64),
    STORYBLOK_WEBHOOK_ALLOWED_IPS: "3.121.25.244,35.159.255.4",
    STORYBLOK_WEBHOOK_EDGE_SECRET: "c".repeat(64),
    STORYBLOK_FIXTURE_URL: `http://127.0.0.1:${fixturePort}`,
    NODE_OPTIONS: `--require=${fileURLToPath(new URL("./storyblok-fetch.cjs", import.meta.url))}`,
  };
}

export async function createWorkspace() {
  const parent = path.join(rootDir, ".local");
  await mkdir(parent, { recursive: true });
  return mkdtemp(path.join(parent, "test-"));
}

export async function copyApplication(directory: string) {
  // Node resolves dependencies from the repository's node_modules.
  // Copy only application files to exclude local secrets and build artifacts.
  for (const entry of [
    "package.json",
    "tsconfig.json",
    "next.config.ts",
    "messages",
    "src",
    "tests/support/fixtures.ts",
    "netlify",
    "netlify.toml",
  ]) {
    await cp(path.join(rootDir, entry), path.join(directory, entry), { recursive: true });
  }
}
