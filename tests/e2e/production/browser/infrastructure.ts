import { setTimeout as delay } from "node:timers/promises";
import type { Browser, Page, Response } from "@playwright/test";

const propagationTimeout = 120_000;
const pollInterval = 5_000;

export function monitor(page: Page) {
  let failed = false;
  page.on("pageerror", () => {
    failed = true;
  });
  page.on("console", (msg) => {
    if (msg.type() === "error" && /hydration|react error #418/i.test(msg.text())) failed = true;
  });
  page.setDefaultTimeout(10_000);
  return () => {
    if (failed) throw new Error("SCRIPT_ERROR");
  };
}

export async function assertDocument(
  page: Page,
  response: Response | null,
  slug: string,
  version?: string,
) {
  const expected = version ? 200 : 404;
  if (!response || response.status() !== expected)
    throw new Error("HTTP " + (response?.status() ?? 0));
  const heading = version ? slug + "-" + version : "Page not found";
  await page
    .getByRole("heading", { level: 1, name: heading, exact: true })
    .waitFor({ timeout: 3000 })
    .catch(() => {
      throw new Error("STALE_CONTENT");
    });
  if (!version) return;
  const robots = await page.locator('meta[name="robots"]').first().getAttribute("content");
  if ((await page.title()) !== heading || !robots?.includes("noindex")) throw new Error("METADATA");
}

export function infrastructure(browser: Browser, url: string, slug: string) {
  async function visit(version?: string) {
    const page = await browser.newPage();
    const check = monitor(page);
    try {
      await assertDocument(page, await page.goto(url), slug, version);
      check();
    } finally {
      await page.close();
    }
  }

  async function propagate(version?: string) {
    const deadline = Date.now() + propagationTimeout;
    while (true) {
      try {
        await visit(version);
        return;
      } catch (error) {
        if (
          Date.now() + pollInterval >= deadline ||
          (error instanceof Error && error.message === "SCRIPT_ERROR")
        )
          throw error;
        await delay(pollInterval);
      }
    }
  }

  async function sitemap() {
    const context = await browser.newContext();
    try {
      const response = await context.request.get(new URL("/sitemap.xml", url).href, {
        timeout: 10000,
      });
      const xml = await response.text();
      if (!response.ok() || !xml.includes("<urlset") || xml.includes(slug))
        throw new Error("SITEMAP");
    } finally {
      await context.close();
    }
  }

  return {
    propagate,
    sitemap,
    async unchanged(version?: string) {
      await visit(version);
      await delay(pollInterval);
      await visit(version);
    },
  };
}
