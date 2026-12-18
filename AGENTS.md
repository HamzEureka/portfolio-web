<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules (portfolio-web)
- The site reads its content from the API (`lib/content/remote.ts`). **In production a failed read must throw** (the last good page stays); never return the demo seed there.
- `app/globals.css` is hash-locked: `npm run verify:css` must pass. New styles go in `app/theme-portal.css` or `app/admin/admin.css`, using `var(--token)` colors only.
- `contract/*.json` and `contract/CONTRACT.sha256` are copies from the `portfolio-api` repository. Do not edit them here; if a test fails because of them, the API repository is the source of truth: copy all three files from it, then run `../scripts/check-contract-sync.sh` (in the parent folder of both repos) before every release. `tests/contract-manifest.test.ts` only proves these files match this repo's own manifest; CI cannot compare the two repositories (separate private repos), so that script is the only drift check across them.
- Secrets never go in the code, the tests, the logs or git. `.env.local` and `.secrets.local` are git-ignored.
- `NEXT_PUBLIC_*` variables are visible to everyone and baked in at build time: never put a secret in one.
- Before using any Next.js API (`revalidateTag`, caching, metadata, route handlers), read the matching page in `node_modules/next/dist/docs/` (see the block above). `app/api/revalidate/route.ts` uses the two-argument `revalidateTag(tag, "max")`: confirm it against those docs first.
- Do not weaken a test, a type or a lint rule to make something pass. Fix the cause, or stop and report.
- Arabic is the primary language: keep both `ar` and `en` texts, and check RTL and the light theme when changing UI.
