import { expect, type Page } from "@playwright/test";
import { signPreviewParams } from "../../support/fixtures";
import { test } from "./fixture";

test.use({ isPreview: true });

async function openSignedPreview(page: Page, baseUrl: string) {
  const params = signPreviewParams("123", "fixture-delivery-token", "1");
  params.set("_storyblok_c", "1");
  // Intercept the editor origin locally so the iframe satisfies the preview CSP.
  const editor = "https://app.storyblok.com/";
  // Bridge uses the iframe protocol when posting to the HTTPS editor.
  const preview = baseUrl.replace("http:", "https:");
  await page.route(`${preview}/**`, async (route) => {
    const request = route.request();
    const response = await page.request.fetch(request.url().replace(preview, baseUrl), {
      method: request.method(),
      headers: request.headers(),
      data: request.postDataBuffer() ?? undefined,
    });
    await route.fulfill({ response });
  });
  await page.route(editor, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `
    <script>
      window.addEventListener("message", event => {
        if (event.data.action === "initialized") document.title = "Bridge ready";
      });
    </script>
    <iframe src="${preview}/en?${params}"></iframe>
  `,
    }),
  );
  await page.goto(editor);
  await expect(page).toHaveTitle("Bridge ready");
  return preview;
}

async function editProfileName(page: Page, preview: string, name: string) {
  const story = {
    id: 1,
    content: {
      component: "page",
      _uid: "home",
      body: [{ component: "profile_intro", _uid: "intro", name }],
    },
  };

  await page.evaluate(
    ({ origin, story }) => window.frames[0].postMessage({ action: "input", story }, origin),
    { origin: preview, story },
  );
}

test("Bridge input updates the signed draft without reloading", async ({ baseUrl, page }) => {
  // Given
  const preview = await openSignedPreview(page, baseUrl);
  const heading = page.frameLocator("iframe").getByRole("heading", { level: 1 });
  await expect(heading).toContainText("Alex");

  // When
  await editProfileName(page, preview, "Edited");

  // Then
  await expect(heading).toHaveText("Edited");
});
