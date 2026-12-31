import { createWebhook } from "../../support/cache";
import { story } from "../../support/fixtures";
import { rehearse } from "../../support/rehearsal.mjs";
import { siteTest } from "../../support/site";

const test = siteTest("production");

test("The controller publishes, revises and removes a story for new and returning visitors", async ({
  site,
}) => {
  await rehearse({ ...site, webhook: createWebhook(site), story });
});
