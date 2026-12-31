# cms-isr-cache-runtime-demo

This demo is a reference implementation of a Next.js site that uses [cms-isr-cache-runtime](https://github.com/northrickle/cms-isr-cache-runtime) with Storyblok on Netlify. It shows how publishing a story invalidates the cache for affected pages in English and Polish.

Editors use a protected preview deployment to check drafts. Publishing a story sends a webhook to the public Netlify deployment, where an Edge Function verifies the source before forwarding the event to Next.js.

The [cms-isr-cache-runtime v0.1.0 integration guide](https://github.com/northrickle/cms-isr-cache-runtime/blob/v0.1.0/docs/integration.md) describes the cache implementation and invalidation rules. [Testing](TESTING.md) explains how to verify the result in a new browser session and in a tab that visited the page before publication.

## Try it without a CMS account

With Node.js 24 and npm installed, run these commands from the repository root. Dependency installation needs access to npm and the public [runtime release](https://github.com/northrickle/cms-isr-cache-runtime/releases/tag/v0.1.0).

```bash
npm ci
npm test
```

Vitest runs against synthetic data. To explore the publication lifecycle locally, follow the [integration tests](TESTING.md#local-checks).

## Connect your own Storyblok space

This repository contains application code and fixtures. Live content and block definitions belong to the CMS. Running the site with your own content requires a compatible EU space.

1. Match the fields consumed by [the application types](src/types/storyblok.ts) and the [registered components](src/components). Use a page story at `home` and a settings story at `site_settings`. Set the home story's real path to `/`.
2. Configure English as the default language and Polish as `pl`. Add a published privacy page and link to it from the settings story.
3. For the compact footer, add the optional text field `footer_copyright` to the `site_settings` block. Enter the complete copyright line. The footer omits it when blank. Publish the settings before deploying the footer change.
4. Copy [the environment template](.env.example) to `.env.local` at the repository root. Use the configuration table below. Keep all credentials outside Git.

For schema and draft edits, sign in to the Storyblok CLI with a scoped account. Export `STORYBLOK_SPACE_ID` in the shell before running `npx storyblok` from the root. The CLI configuration reads the process environment. Refresh local exports before making a change, limit pushes to the intended data and verify the result in Storyblok. The ignored `.storyblok/` directory is disposable.

## Local development

Use a trusted HTTPS certificate and key matching your development host at the paths configured in `.env.local`. For remote development set `DEV_ALLOWED_ORIGINS` to the allowed hostnames. Run `npm run dev` from the root and open the development URL on port 3000. Use a trusted network because the server binds to all interfaces.

For drafts, open the URL through the Storyblok Visual Editor. Unsigned preview requests should return 403. If necessary, configure the editor's Polish language ID in `STORYBLOK_EDITOR_PL_LANGUAGE_ID`. Restart after changing environment variables.

## Deploy to Netlify

Use a Storyblok space administrator account and access to both Netlify projects.

1. Connect the same revision to separate public and preview projects. Leave the base and package directories empty. [netlify.toml](netlify.toml) sets the build command, output directory and Edge Functions. Review access to secrets for untrusted deploys and disable public deployment links if the site address should stay private.
2. Configure each project's build and function environment using the table. Generate three independent public-project secrets by running `openssl rand -hex 32` three times in a private administrator terminal. Each invocation returns 64 lowercase hex characters.
3. Deploy both projects. Point the [Visual Editor](https://www.storyblok.com/docs/concepts/visual-editor) at the preview HTTPS origin. Confirm that the signed editor displays the draft while the public project serves published content.
4. Configure a [Storyblok webhook](https://www.storyblok.com/docs/concepts/webhooks) for published, unpublished, deleted and moved stories. Use the public project's HTTPS origin followed by `/api/cache/revalidate-storyblok?token=<webhook-secret>`. Treat this URL as a secret.
5. Verify the webhook on a reviewed change. Expect HTTP 200 and the new content on a fresh public visit without rebuilding. Follow the [production checks](TESTING.md#production-checks) for a full rehearsal.

| Variable                               | Public                                              | Preview                                   |
| -------------------------------------- | --------------------------------------------------- | ----------------------------------------- |
| `STORYBLOK_IS_PREVIEW`                 | `false`                                             | `true`                                    |
| `STORYBLOK_SPACE_ID`                   | Numeric space ID                                    | Same ID                                   |
| `STORYBLOK_DELIVERY_API_TOKEN`         | Public delivery token                               | Preview delivery token used by the editor |
| `SITE_URL`                             | Public HTTPS origin for metadata and sitemap        | Omit                                      |
| `SITE_TITLE`                           | Optional fallback title                             | Optional                                  |
| `GOOGLE_SITE_VERIFICATION`             | Optional verification value                         | Omit                                      |
| `PRIVACY_POLICY_URL`                   | Full HTTPS policy URL for errors                    | Same URL                                  |
| `NEXT_PUBLIC_TEST_GLOBAL_ERROR`        | Omit. [Error page test](TESTING.md#error-page-test) | Omit                                      |
| `STORYBLOK_WEBHOOK_REVALIDATION_TOKEN` | Webhook secret                                      | Omit                                      |
| `STORYBLOK_WEBHOOK_EDGE_SECRET`        | Shared Edge and Next.js proof secret                | Omit                                      |
| `ADMIN_REVALIDATION_TOKEN`             | Separate administrator secret                       | Omit                                      |
| `STORYBLOK_WEBHOOK_ALLOWED_IPS`        | Comma-separated IPv4 addresses for the space region | Omit                                      |

Check the current webhook source addresses for your region. Invalid or missing allowlists block delivery. Both cache endpoints are disabled in preview. Keep Management API credentials out of both deployments.

## Administrative cache invalidation

An administrator with Bash, curl and the public project's separate admin token can invalidate all entries. Run the following from the repository root in a trusted terminal, replacing the example origin.

```bash
BASE_URL=https://example.com ./scripts/revalidate-all.sh
```

**Check the destination before confirming.** Enter the admin token at the hidden prompt. A successful request to `POST /api/cache/revalidate-all` returns HTTP 200. Subsequent visits regenerate entries. The command does not warm the site.

## License

[MIT](LICENSE)

## Trademarks

Storyblok is a trademark of Storyblok GmbH.

This is an independent open-source project and is not affiliated with, endorsed by, or sponsored by Storyblok GmbH.

All references to Storyblok are made solely for identification and compatibility purposes.

Vercel, the Vercel design, Next.js and related marks, designs and logos are trademarks or registered trademarks of Vercel, Inc. or its affiliates in the US and other countries.
