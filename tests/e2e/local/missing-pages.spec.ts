import { expect } from "@playwright/test";
import { test } from "./fixture";

for (const slug of ["/en/site_settings", "/en/missing"]) {
  test(`The 404 page for ${slug} keeps the policy link in the footer`, async ({
    page,
    baseUrl,
  }) => {
    const response = await page.goto(baseUrl + slug);
    expect(response?.status()).toBe(404);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(main.getByRole("link")).toHaveCount(0);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/en/privacy-policy",
    );
  });
}
