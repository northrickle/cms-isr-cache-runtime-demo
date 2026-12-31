import { expect } from "@playwright/test";
import { test, widths } from "./fixture";

for (const width of widths) {
  test(`The footer policy link opens with Enter at ${width}px`, async ({ page, baseUrl }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(baseUrl);

    const main = page.getByRole("main");
    const privacyLink = page.getByRole("contentinfo").getByRole("link", { name: "Privacy Policy" });
    await expect(privacyLink).toHaveAttribute("href", "/en/privacy-policy");
    await privacyLink.focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(`${baseUrl}/en/privacy-policy`);
    await expect(main.getByRole("heading", { name: "Privacy Policy", level: 1 })).toBeVisible();
  });

  test(`The policy fits the viewport at ${width}px`, async ({ page, baseUrl }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(baseUrl + "/en/privacy-policy");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: testInfo.outputPath("privacy.png"), fullPage: true });
  });
}
