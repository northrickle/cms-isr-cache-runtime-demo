import { expect } from "@playwright/test";
import { test } from "./fixture";

test.use({
  locale: "pl-PL",
  colorScheme: "dark",
  viewport: { width: 375, height: 900 },
});

test("The browser language selects the Polish homepage", async ({ page, baseUrl }) => {
  await page.goto(baseUrl);
  await expect(page).toHaveURL(`${baseUrl}/pl`);
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.getByRole("navigation", { name: "Język" })).toHaveCount(1);
});

test("Switching to English does not change the default language", async ({ page, baseUrl }) => {
  await page.goto(baseUrl);
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(`${baseUrl}/en`);
  await page.goto(baseUrl);
  await expect(page).toHaveURL(`${baseUrl}/pl`);
});

test("A new document resets the theme without persisting it", async ({ page, baseUrl }) => {
  await page.goto(baseUrl);
  await page.getByRole("button", { name: "Włącz jasny motyw" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(`${baseUrl}/en`);
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
});

test("The Polish policy displays the translated heading", async ({ page, baseUrl }) => {
  await page.goto(`${baseUrl}/pl/privacy-policy`);
  await expect(page.getByRole("heading", { name: "Privacy Policy for Poland" })).toBeVisible();
});
