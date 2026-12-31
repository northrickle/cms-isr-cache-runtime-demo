# Working conventions

Prioritize readability and explicit intent over shorter code or removing repetition.

- Keep replies brief. Skip routine announcements and share updates when there is a significant finding, blocker, or decision.
- Use Storyblok's terms “block” and “story.” Preserve SDK names.

## Code

- Order imports by group: built-in Node.js modules, external packages, internal aliases, then relative imports. Keep the existing order within each group. Preserve the position and order of side-effect-only imports.
- Express intent directly. Use mechanisms for their intended purpose and avoid relying on incidental effects.
- Give each function or component one coherent responsibility. Separate JSX, interactions, calculations, and integrations.
- Name things by role, such as trigger/content and mobile/desktop/shared. Use `is` or `has` for booleans, `handle` for handlers, and `Ref` for refs.
- Separate stages with blank lines. Prefer early returns and move complex handlers out of JSX.
- Introduce abstractions and split files when they make code easier to understand or verify. Avoid artificial layers and excessive function splitting.
- Share UI through components. Give independent components complete styles of their own without sharing class fragments.
- Use tokens. Give meaningful numbers and DOM selectors named constants.
- Use comments to explain reasons and constraints.

## Web architecture

- In `features/<name>`, put UI in `components`, React refs and effects in `hooks`, logic and DOM operations in `lib`, CMS adapters in `lib/storyblok`, and types in `types.ts`. Keep tests alongside the code.
- Put shared infrastructure in `src/lib` and shared UI in `src/components`. Keep both independent of features. Use the `@/` alias to consume another module through its entry point. Use relative imports for implementation details such as companion tests, private helpers, and types owned by the same module. Choose by the role of the import.
- Keep domain code independent of React, the DOM, and SDKs. Adapters depend on domain code.
- Keep data and secrets on the server. Use `"use client"` at the required boundaries and omit it from descendant modules.
- Pass shared UI data such as preview state through Context instead of intermediary components.
- Keep one source of state. Use the native state of `details` and `summary`. Clean up effects and listeners.

## Verification and formatting

- Test meaningful product risks and regressions. Avoid tests of the framework, obvious implementation details, or the presence of JSX. Avoid duplicate coverage.
- Preserve behavior when refactoring and run relevant checks.
- Wrap Tailwind classes at 100 characters using ESLint. Prettier preserves line breaks but does not split strings.
- Avoid formatting-only changes to keep diffs focused and reviewable.
- Apply autofixes only to files in the task. Run `npx eslint <files> --fix` from the repository root. Format the entire repository only on explicit request.

## Documentation

- Start with the goal, outcome, and main steps or decisions. Put details later.
- Keep headings and paragraphs short and focused. Number procedures, use bullets for facts and checklists for verification, and keep nesting shallow.
- Give commands a working directory, account, prerequisites, and expected result. Break long procedures into stages. Highlight required actions and place optional explanations after them.
- Use tables for comparisons and diagrams for relationships when helpful. Highlight decisions and acceptance criteria sparingly. Link to sources for details.

## Choosing between Storyblok and code changes

- If a fix can be made in Storyblok or in code, favor the option with less work and lower risk. Consider how many stories it affects, whether the issue is likely to recur, and how easy the change is to verify and undo.
- For a local content issue, name the story and field an editor can change. If the issue keeps recurring across stories, consider whether a code change would reduce ongoing work.

## Design references

- [Design tokens](src/app/tokens.css)
- [Tailwind mappings](src/app/globals.css)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Working with tests

- For material behavior changes, describe the risk, expected outcome and regression test for owner review before changing the implementation. Preserve approved assertions during refactors. Explain proposed contract changes separately.
- Reproduce regressions with focused tests when practical. Keep scenario names and diagnostics in English. See [Testing](TESTING.md) for checks and prerequisites.
- Use local fixtures for development. Never request the production E2E token or approve a protected run. Keep the controller independent of npm dependencies and the application. The browser receives synthetic data and a site origin only.
- Keep production identifiers, screenshots, traces, credentials, CMS exports and real editorial content out of source, logs and public artifacts.

## Storyblok workflow

Storyblok is authoritative. Pull current data before editing, use the signed-in CLI or Management API with the owner's scoped PAT, restrict pushes to the task and verify results in the CMS. Leave publication to the owner. Block schema edits may affect existing stories immediately, even when content changes are drafts.
