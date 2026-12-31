import type { Browser, Page } from "@playwright/test";
import { assertDocument, monitor } from "./infrastructure.ts";

export function visitors(browser: Browser, url: string, slug: string) {
  async function visit() {
    const page = await browser.newPage();
    const check = monitor(page);
    await assertDocument(page, await page.goto(url), slug, "A");
    check();
    return { page, check };
  }
  type Visitor = Awaited<ReturnType<typeof visit>>;
  let reload: Visitor, revisit: Visitor, navigation: Visitor, history: Visitor;

  async function follow(page: Page, language: string) {
    const destination = new URL("/" + language + "/" + slug, url).href;
    // A full document load would skip the Next.js client router being tested.
    const document = await page.evaluateHandle(() => window.document);
    try {
      await page.getByRole("link", { name: "Test " + language, exact: true }).click();
      await page.waitForURL(destination);
      if (!(await document.evaluate((value) => value === window.document))) throw new Error();
    } catch {
      throw new Error("NAVIGATION");
    } finally {
      await document.dispose();
    }
  }

  return {
    async prepare() {
      [reload, revisit, navigation, history] = await Promise.all([
        visit(),
        visit(),
        visit(),
        visit(),
      ]);
      await revisit.page.goto("about:blank");
      await follow(navigation.page, "pl");
      await follow(history.page, "pl");
    },
    async reload(version?: string) {
      await assertDocument(reload.page, await reload.page.reload(), slug, version);
      reload.check();
    },
    async revisit(version?: string) {
      await revisit.page.goto("about:blank");
      await assertDocument(revisit.page, await revisit.page.goto(url), slug, version);
      revisit.check();
    },
    async navigate() {
      await follow(navigation.page, "en");
      // A client transition can reuse the previously visited page until its cache expires.
      const heading = navigation.page.getByRole("heading", { level: 1 });
      await heading.waitFor({ state: "visible" });
      const text = await heading.innerText();
      navigation.check();
      if (text === slug + "-A") return "A";
      if (text === slug + "-B") return "B";
      throw new Error("NAVIGATION");
    },
    async history() {
      const { page, check } = history;
      await page.goBack();
      await page.waitForURL(url);
      const text = await page.getByRole("heading", { level: 1 }).innerText();
      check();
      return text === slug + "-A" ? "A" : text === slug + "-B" ? "B" : "other";
    },
  };
}
