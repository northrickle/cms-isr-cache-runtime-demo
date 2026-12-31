import { expect } from "@playwright/test";
import { test, widths } from "./fixture";

for (const width of widths) {
  test(`Skip to content moves keyboard focus to main at ${width}px`, async ({
    page,
    baseUrl,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(baseUrl);

    const main = page.getByRole("main");
    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();

    await page.keyboard.press("Enter");
    await expect(main).toBeFocused();
    await expect(main.getByRole("heading", { name: "Alex Example" })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("home.png") });
  });
}
