# Testing cms-isr-cache-runtime-demo

Start with local checks. They use synthetic content and a loopback Storyblok fixture. Only the manually approved production workflow changes a live space.

## Local checks

Run any suite independently or use **`npm run test:local`** for all seven suites. The combined command runs them sequentially to limit resource usage, continues after failures and exits with a nonzero status if any suite failed. CI reports each suite separately.

### Prepare the local environment

1. Use a regular development account with Node.js 24 at the repository root. Run `npm ci` to install the pinned dependencies. The controller and admin tests use only Node built-ins and system tools.
2. For browser tests and the rehearsal, run `npx playwright install chromium`. On Linux, install the Playwright system dependencies if missing.
3. For the admin suite, use Linux with Bash and the util-linux `script` command.

Run the commands below from the same directory and account. A successful check exits with status zero. No Storyblok account or production credentials are needed.

| Command                                                     | What a passing check establishes                                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run format:check`, `npm run lint`, `npm run typecheck` | Formatting, lint and application type checks pass                                                                        |
| `npm test`                                                  | Rendering, metadata, link handling, access controls and Edge proofs work with controlled inputs                          |
| `npm run test:browser`                                      | Chromium can navigate the local site, use the keyboard and change language and theme                                     |
| `npm run test:isr`                                          | Production and preview builds handle content changes, rejected events, dependencies and missing pages correctly          |
| `npm run test:netlify`                                      | The Netlify Dev emulator forwards allowed requests and protects preview and cache routes                                 |
| `npm run test:controller`                                   | The controller handles ambiguous creation, cleanup and silent browser processes                                          |
| `npm run test:admin`                                        | The interactive admin command handles confirmation, authentication and errors using a fake curl on Linux with util-linux |
| `npm run test:rehearsal`                                    | The production scenario runs against a local build with a fake Management API and real Chromium                          |

The rehearsal runs Chromium directly through local Playwright and disables sandboxing for this fixture. Regular CI runs the rehearsal without production credentials.

The [production E2E workflow](.github/workflows/production-e2e.yml) checks that Chromium starts with sandboxing enabled before running the publication scenario. The workflow currently runs on manual dispatch. The container check runs only with production E2E, so a regression in the test infrastructure can go undetected until the next run.

### Reproduce a failure

Use the scenario name from the report. Each command runs the selected cases and reports their individual results.

```bash
npm test -- -t "Story links use the current slug"
npm run test:isr -- -t "A draft remains private"
npm run test:netlify -- -t "The origin rejects an invalid token"
npm run test:browser -- --grep "Skip to content"
node --test --test-name-pattern="Cancellation" tests/integration/admin.test.mjs
node --test --test-name-pattern="missing story" tests/integration/controller.test.mjs
```

To check order independence, run `npm run test:isr -- --sequence.shuffle --sequence.seed=842` or replace `test:isr` with `test:netlify`. Record the seed with any failure. A passing run should have the same results as a normal run.

### Review a scenario

- Name the observable behavior. Identify the regression it catches and the evidence that distinguishes success from a false positive.
- Show **Given**, **When** and **Then** in the test. Blank lines suffice for short cases. Keep relevant data, cache preparation and assertions visible.
- Give independent behaviors separate results. Keep multiple assertions together when they establish one outcome.
- Check the case alone and in a shuffled suite. Preserve approved assertions and review contract changes separately.

ISR, Netlify, browser and rehearsal runs can overlap. Each uses a temporary application directory under `.local`. Integration files run sequentially within a suite to reuse an immutable build per mode. Each case starts a separate Next.js process from a copy with its own Storyblok fixture and request history. Playwright shares a development server per worker and gives each test a new browser context.

## Risks covered locally

| Risk                                                                 | Observable evidence                                                                                                                                       |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Draft exposure](tests/integration/isr/invalidation.test.ts)         | After global invalidation, the visit reads `published` again, shows the public heading and contains no draft text.                                        |
| [Stale content](tests/integration/isr/publication.test.ts)           | Publication waits for a visit to fetch the update. Both languages then show it.                                                                           |
| [Excessive invalidation](tests/integration/isr/dependencies.test.ts) | Settings update both footers without refetching page content. Moving the policy preserves unrelated entries.                                              |
| [Missing or hidden pages](tests/integration/isr/publication.test.ts) | A new publication replaces a cached 404. The sitemap follows noindex, unpublication and deletion.                                                         |
| [Temporary outage](tests/integration/isr/availability.test.ts)       | A Delivery API 503 causes an error. The next visit recovers without an editorial event.                                                                   |
| [Unauthorized changes](tests/integration/netlify/webhook.test.ts)    | Edge rejects a spoofed IP. The origin rejects invalid tokens, spaces and oversized payloads.                                                              |
| [Wrong credentials](tests/integration/netlify/admin.test.ts)         | Only the admin token permits global invalidation. The [command](tests/integration/admin.test.mjs) passes the token through stdin.                         |
| [Preview leaks](tests/integration/netlify/preview.test.ts)           | Unsigned requests fail. Signed responses disable browser and CDN caching. [Repeated visits](tests/integration/isr/preview.test.ts) show the latest draft. |
| [Unsafe cleanup](tests/integration/controller.test.mjs)              | Deletion requires an existing story. Cleanup tolerates absence and refuses another editor's story.                                                        |

The emulator cannot establish whether the deployed network, webhook configuration and CDN work together. See the [runtime integration guide](https://github.com/northrickle/cms-isr-cache-runtime/blob/v0.1.0/docs/integration.md) for the cache contract.

## Error page test

Use a temporary Netlify deploy to check the global error page and its privacy policy link. During local development, the [error probe](src/app/GlobalErrorProbe.tsx) is enabled automatically.

1. For the test build, set `STORYBLOK_IS_PREVIEW=false`, `NEXT_PUBLIC_TEST_GLOBAL_ERROR=true` and `PRIVACY_POLICY_URL` to the published policy’s HTTPS URL. Deploy the site.
2. Open `/en?test-global-error=1`. Expect **We couldn’t display this page / Nie udało się wyświetlić strony**. Verify that **Privacy Policy / Polityka prywatności** opens the policy in a new tab.
3. Remove `NEXT_PUBLIC_TEST_GLOBAL_ERROR` and rebuild. Verify that the same URL now shows the English homepage.

## Production checks

**This test temporarily publishes synthetic content on the public site.** It sends real CMS requests and waits for normal webhooks. It never calls a revalidation endpoint directly.

```mermaid
flowchart LR
  Controller -->|Management API| Storyblok
  Storyblok -->|webhook| Netlify
  Netlify --> Next.js
  Controller <-->|JSON over standard streams| Chromium
  Chromium -->|public visits| Netlify
```

### Prepare the protected environment

1. As repository owner, create the GitHub environment `production-e2e`. Restrict it to the main branch and require owner approval. For a single maintainer allow approval of your own manual runs. Confirm the rules are active before adding credentials.
2. Set environment secrets `SITE_URL` (HTTPS origin), `STORYBLOK_SPACE_ID` and `STORYBLOK_E2E_TOKEN`. Use a separate [scoped PAT](https://www.storyblok.com/cl/scoped-personal-access-tokens) restricted to stories in the intended space. Confirm it supports creation, updating, publishing, unpublishing and deletion. It can affect other stories in that space.
3. Check that the model accepts page, SEO, profile intro, contact section and link item blocks. Verify both EN and PL routes can render the same test data. Review the [deployment configuration](README.md#deploy-to-netlify).
4. Review the exact main revision, [workflow](.github/workflows/production-e2e.yml), [controller](tests/e2e/production/controller) and [browser image](tests/e2e/production/browser/Dockerfile). The controller uses built-in Node modules. The browser container receives only the public origin, synthetic slug and commands. No host paths or Docker socket are mounted.
5. In GitHub Actions, manually run **Production cache revalidation** on main. Verify the SHA before approving the environment. Expect each required step and both cleanup checks to pass. Run twice before release.

### What the scenario checks

The [scenario](tests/e2e/production/controller/scenario.mjs) uses one story per attempt. It checks a missing URL twice, creates draft A, publishes A, saves draft B, publishes B, unpublishes, republishes and deletes. The public page must retain A while B is a draft. The test checks the heading, title, robots directive and sitemap. No permanent navigation is edited.

**Infrastructure** opens a fresh browser context for each attempt. It allows up to 120 seconds per transition, retrying every five seconds. A fresh public read establishes when to test existing sessions. It cannot prove a particular cache hit or propagation to every region.

**User** keeps separate sessions from version A for reload, direct revisit, internal navigation and history. Once infrastructure sees B, a normal reload and a direct revisit must show B on the first attempt. Reload after unpublishing and revisit after deletion must return 404.

**Internal links** can reuse cached content because editorial updates are infrequent. The visitor opens EN on A, follows the PL link, then returns through the EN link after publication of B. The test verifies that navigation preserves the document, reaches the expected URL and displays the heading for A or B. It reports which version appeared. Back history is observational. A tab left open without interaction may keep showing A.

### Diagnose failures

| Result                                  | First check                                                                |
| --------------------------------------- | -------------------------------------------------------------------------- |
| CMS HTTP error                          | Space, token scopes and the block schema                                   |
| Infrastructure timeout or stale content | Publication status, webhook delivery, Edge allowlist and deployed revision |
| Infrastructure passes, User fails       | Browser history, prefetch and Next.js client navigation                    |
| Browser fails before creation           | Image digest, sandbox, protocol and runner resources                       |
| Cleanup fails or a job is killed        | Inspect the exact run-specific story manually                              |

The first unhandled failure stops the scenario and triggers story and browser cleanup. The report includes the phase, the browser command when one fails, and a filtered error reason. Later checks do not run, and the controller reports no skipped phases.

Forced cancellation may prevent cleanup. In Storyblok, look up `e2e-cache-revalidation-<run-id>-<attempt>` using the Actions run ID and attempt. Verify the exact slug, generated E2E name, synthetic content and noindex flag. Delete only the matching test story. Verify the URL returns 404. Never bulk-delete by prefix.

Keep raw CMS responses, browser traces, screenshots, site URLs and secrets out of public logs and artifacts.

## Add a scenario

Describe the user-visible outcome and regression it detects. Choose the smallest layer that can observe the failure. Reproduce the failure, review the expectation with the owner and keep the assertion independent of implementation details.
