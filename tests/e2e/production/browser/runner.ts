import { createInterface } from "node:readline";
import { chromium } from "@playwright/test";
import { infrastructure } from "./infrastructure.ts";
import { visitors } from "./user.ts";

const browser = await chromium.launch({
  headless: true,
  chromiumSandbox: process.env.LOCAL_FIXTURE !== "1",
});
let infra: ReturnType<typeof infrastructure>;
let user: ReturnType<typeof visitors>;

async function execute(command: string, origin: string, slug: string, version?: string) {
  switch (command) {
    case "start": {
      const url = new URL("/en/" + slug, origin).href;
      infra = infrastructure(browser, url, slug);
      user = visitors(browser, url, slug);
      return;
    }
    case "infrastructure.missing":
      return infra.propagate();
    case "infrastructure.published":
      return infra.propagate(version);
    case "infrastructure.private":
      return infra.unchanged(version);
    case "infrastructure.sitemap":
      return infra.sitemap();
    case "user.prepare":
      return user.prepare();
    case "user.reload":
      return user.reload(version);
    case "user.revisit":
      return user.revisit(version);
    case "user.navigate":
      return user.navigate();
    case "user.history":
      return user.history();
    default:
      throw new Error("BROWSER");
  }
}

try {
  for await (const line of createInterface({ input: process.stdin })) {
    const { id, command, origin, slug, version } = JSON.parse(line);
    try {
      const observation = await execute(command, origin, slug, version);
      console.log(JSON.stringify({ id, success: true, observation }));
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      const safe = /^(HTTP \d{3}|STALE_CONTENT|NAVIGATION|METADATA|SCRIPT_ERROR|SITEMAP)$/.test(
        reason,
      );
      console.log(JSON.stringify({ id, success: false, error: safe ? reason : "BROWSER" }));
    }
  }
} finally {
  await browser.close();
}
