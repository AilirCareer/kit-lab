# Payload Reusable Kit

A modular, brand-agnostic **Payload CMS v3 + Next.js 16 + Cloudflare Workers (D1 SQLite & R2)** foundation for launching independent websites while keeping shared CMS infrastructure synchronized across downstream webapps.

## Creating a New Linked Webapp

Always clone with full Git history so downstream projects can receive GitHub Release notifications and automated sync PRs from `upstream`:

```bash
git clone https://github.com/AilirCareer/payload-reusable-kit.git my-new-app
cd my-new-app
git remote rename origin upstream
git remote add origin https://github.com/AilirCareer/my-new-app.git
pnpm install
```

Next, customize your project-owned files (listed in `.kit-sync.json` under `protectedPaths` so kit merges never overwrite them):

1. Configure identity, branding, locale (`en`/`ar`, `ltr`/`rtl`), and enabled modules in [`src/config/site.config.ts`](src/config/site.config.ts).
2. Copy [`.env.example`](.env.example) to `.env` with fresh 32-byte secrets for `PAYLOAD_SECRET`, `CRON_SECRET`, and `PREVIEW_SECRET`.
3. Update [`wrangler.jsonc`](wrangler.jsonc) (`name`, `database_name`, `database_id`, `WORKER_SELF_REFERENCE.service`) and [`package.json`](package.json) (`name`).
4. Generate initial Drizzle migrations and Payload types:
   ```bash
   pnpm payload migrate:create
   pnpm generate:types
   pnpm generate:importmap
   ```
5. Push your new repo (`git push -u origin main`), then register `"AilirCareer/my-new-app"` in [`.github/downstream-repos.json`](.github/downstream-repos.json) inside `payload-reusable-kit`.

## Downstream Release Notifications & Syncing

Publishing a **GitHub Release tag** (for example `v1.0.1`) in `AilirCareer/payload-reusable-kit`:

1. Triggers [`.github/workflows/notify-downstream.yml`](.github/workflows/notify-downstream.yml).
2. Sends a `kit-updated` repository dispatch event to every webapp in [`.github/downstream-repos.json`](.github/downstream-repos.json).
3. Each downstream webapp runs [`.github/workflows/sync-from-kit.yml`](.github/workflows/sync-from-kit.yml), preserves `protectedPaths`, and opens a reviewable Pull Request (`kit-update` label) with the release changelog — triggering GitHub and email notifications.

### One-Time GitHub Secret Setup (`KIT_SYNC_TOKEN`)

Because `AilirCareer/payload-reusable-kit` is private, cross-repo dispatch and fetch require a fine-grained Personal Access Token:

1. In GitHub Settings -> Developer settings -> Fine-grained personal access tokens, create a token scoped to `AilirCareer/payload-reusable-kit` and your webapp repos with:
   - **Contents:** Read and write
   - **Pull requests:** Read and write
   - **Issues:** Read and write
2. Save it as repository secret `KIT_SYNC_TOKEN` in `payload-reusable-kit` and each linked webapp.

### Local Sync CLI

```bash
pnpm kit:status        # Check commits behind upstream release tags
pnpm kit:sync          # Create a chore/kit-sync-* branch, merge latest release, preserve protectedPaths
```

## Essential Commands (`pnpm`)

- Development server: `pnpm dev`
- Payload types & Admin import map: `pnpm generate:types` / `pnpm generate:importmap`
- Type check: `pnpm exec tsc --noEmit`
- Lint & dead-code scan: `pnpm lint` / `pnpm knip`
- Integration tests: `pnpm test:int`
- E2E tests: `pnpm test:e2e`
- Production build & Cloudflare deploy: `pnpm build:next` / `pnpm deploy`
