---
name: payload-scaffold-project
description: Use when creating a new independent website or web application from payload-reusablekit, configuring site.config.ts, selecting optional modules, and initializing clean project metadata and migrations.
---

# Scaffold a New Project from `payload-reusablekit`

## 1. Clone With Shared History (Keep `upstream` Link)
Do **not** create the repo with GitHub's "Use this template" button (that removes shared commit history). Clone directly so future kit releases can merge cleanly:

```bash
git clone https://github.com/AilirCareer/payload-reusable-kit.git my-new-app
cd my-new-app
git remote rename origin upstream
git remote add origin https://github.com/AilirCareer/my-new-app.git
```

## 2. Configure Identity, Modules, and Cloudflare Bindings
1. Gather target identity (`name`, `shortName`, `tagline`, `domain`, `defaultDescription`), locale (`en`/`ar`, `ltr`/`rtl`, `timezone`, `enableHijriDates`), branding colors/logos, `postSlugStrategy` (`title-slug` vs `date-id`), and required modules (`videos`, `audio`, `galleries`, `books`, `contentBundles`, `microPosts`, `arabicEditorial`).
2. Update `src/config/site.config.ts`, `src/config/site.collections.ts`, `package.json` (`name`, `scripts.build: "node scripts/cloudflare-or-next-build.mjs"`, `scripts.build:next`), and `wrangler.jsonc` (`name`, `database_name`, `database_id`, `WORKER_SELF_REFERENCE.service`).
3. Create `.env` from `.env.example` with fresh random 32-byte secrets for `PAYLOAD_SECRET`, `CRON_SECRET`, and `PREVIEW_SECRET`.
4. Ensure `src/migrations/` is clean, then install and initialize schema/types:
   - `pnpm install`
   - `pnpm payload migrate:create`
   - `pnpm generate:types`
   - `pnpm generate:importmap`
5. Verify TypeScript & Vitest:
   - `pnpm exec tsc --noEmit`
   - `pnpm test:int`

## 3. Register Downstream Release Notifications
1. Push the new webapp repo (`git push -u origin main`).
2. Add the repo's `KIT_SYNC_TOKEN` Actions secret (fine-grained PAT with `Contents: Read & Write`, `Pull requests: Read & Write`, and `Workflows: Read & Write` on both `AilirCareer/payload-reusable-kit` and `AilirCareer/my-new-app`).
3. Add `"AilirCareer/my-new-app"` to `.github/downstream-repos.json` inside `AilirCareer/payload-reusable-kit`.
4. Use `pnpm kit:status` and `pnpm kit:sync` locally whenever checking for or merging kit releases.
