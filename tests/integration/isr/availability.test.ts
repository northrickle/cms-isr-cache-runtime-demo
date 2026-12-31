import { expect } from "vitest";
import { story } from "../../support/fixtures";
import { siteTest } from "../../support/site";

const test = siteTest("production");

test("A temporary CMS outage does not cache a missing story", async ({ site }) => {
  const { read, publishStory, unavailable } = site;

  // Given
  const recovery = story(49, "recovery");
  publishStory(recovery);
  unavailable.add(recovery.slug);
  expect((await read("/recovery")).status).toBe(500);

  // When
  unavailable.clear();

  // Then
  expect((await read("/recovery")).status, "An outage must not cache a missing story").toBe(200);
});
