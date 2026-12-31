const original = { version: "A" };
const updated = { version: "B" };

async function verifyMissingPage(story, browser) {
  await story.checkAvailable();
  // Cache the initial 404 and check a repeat visit before publishing.
  await browser.send("infrastructure.missing");
  await browser.send("infrastructure.missing");
}

async function verifyDraftIsPrivate(story, browser) {
  await story.create();
  await browser.send("infrastructure.private");
}

async function verifyFirstPublication(story, browser) {
  await story.publish();
  await browser.send("infrastructure.published", original);
  await browser.send("infrastructure.sitemap");
  await browser.send("user.prepare", original);
}

async function verifyDraftUpdateIsPrivate(story, browser) {
  await story.update();
  await browser.send("infrastructure.private", original);
}

async function verifyPublishedUpdate(story, browser) {
  await story.publish();
  await browser.send("infrastructure.published", updated);
  await browser.send("user.reload", updated);
  await browser.send("user.revisit", updated);

  // Client navigation can reuse cached content. Report what the visitor saw.
  for (const command of ["user.navigate", "user.history"]) {
    const { observation } = await browser.send(command);
    if (["A", "B", "other"].includes(observation))
      console.log(command + " observed " + observation);
  }
}

async function verifyUnpublishing(story, browser) {
  await story.unpublish();
  await browser.send("infrastructure.missing");
  await browser.send("user.reload");
}

async function verifyRepublishing(story, browser) {
  await story.publish();
  await browser.send("infrastructure.published", updated);
  await browser.send("user.revisit", updated);
}

async function verifyDeletion(story, browser) {
  await story.delete();
  await browser.send("infrastructure.missing");
  await browser.send("user.revisit");
}

// Never send raw exceptions, URLs or response bodies to the public log.
function safeReason(error) {
  const cmsError =
    /^CMS (find|create|read|publish|update|unpublish|delete) (HTTP \d{3}|timeout|failed|invalid response)$/;
  if (cmsError.test(error?.message)) return error.message;
  if (error?.message === "Unexpected test story") return "ownership check failed";
  if (error?.message === "Story still exists after deletion")
    return "story still exists after deletion";
  if (error?.message === "Check creation result manually") return "creation unconfirmed";

  const allowed =
    /^(CMS HTTP \d{3}|HTTP \d{3}|STALE_CONTENT|NAVIGATION|METADATA|TIMEOUT|BROWSER|CLEANUP|SCRIPT_ERROR|SITEMAP)$/;
  return allowed.test(error?.message) ? error.message : "failed";
}

async function cleanup(story, browser, failures) {
  try {
    await story.cleanup();
  } catch (error) {
    failures.push("CMS cleanup " + safeReason(error).replace(/^CMS /, ""));
  }

  try {
    await browser.close();
  } catch (error) {
    failures.push("Browser cleanup " + safeReason(error));
  }
}

export async function runScenario(story, browser, target) {
  const failures = [];
  let phase = "Browser startup";
  let failedCommand;
  const observedBrowser = {
    async send(command, data) {
      try {
        return await browser.send(command, data);
      } catch (error) {
        failedCommand = command;
        throw error;
      }
    },
  };

  try {
    await observedBrowser.send("start", target);

    phase = "Missing page";
    await verifyMissingPage(story, observedBrowser);

    phase = "Private draft";
    await verifyDraftIsPrivate(story, observedBrowser);

    phase = "First publication";
    await verifyFirstPublication(story, observedBrowser);

    phase = "Private draft update";
    await verifyDraftUpdateIsPrivate(story, observedBrowser);

    phase = "Published update";
    await verifyPublishedUpdate(story, observedBrowser);

    phase = "Unpublishing";
    await verifyUnpublishing(story, observedBrowser);

    phase = "Republishing";
    await verifyRepublishing(story, observedBrowser);

    phase = "Deletion";
    await verifyDeletion(story, observedBrowser);
  } catch (error) {
    const location = failedCommand ? `${phase} (${failedCommand})` : phase;
    failures.push(`${location}: ${safeReason(error)}`);
  } finally {
    await cleanup(story, browser, failures);
  }

  if (failures.length) throw new Error(failures.join(", "));
}
