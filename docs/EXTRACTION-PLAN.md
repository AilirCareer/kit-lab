# Phased Migration & Extraction Plan

**Source Application (Must Remain Untouched & Fully Functional):** `C:\Users\Admin\Desktop\DEV\payload-core`  
**Target Reusable Starter:** `C:\Users\Admin\Desktop\DEV\payload-reusablekit`  

---

## 1. Migration Strategy & Scope Breakdown

To guarantee **zero regression risk** to the live `payload-core` site, extraction will follow an **Out-of-Place Cleanroom Copy & Refactor** strategy into `C:\Users\Admin\Desktop\DEV\payload-reusablekit`. `payload-core` serves strictly as the read-only reference source.

### High-Level Disposition Summary

| Disposition | Items |
| :--- | :--- |
| **Extract As Core (`src/core/`, `src/collections/`, `src/globals/`)** | `Users`, `Media` (+ `multipart.ts` & `foldersAndBulk.ts`), `Pages`, `Posts`, `Categories`, `Header`, `Footer`, RBAC access rules, `r2Client.ts`, `r2DirectUpload.ts` (+ Vitest suite), `downloadFilename.ts`, `MediaLibrary/*`, `TableCells/*`, `CategoryTreeField`, `CollectionStatsFilter`, `BeforeDashboard`, `AdminMobileNav`, `AdminPwa` (+ `PwaInstall/usePwaInstall`), `SeoLivePreview`, `isCloudflareWorkers` + `loadSharp.node` + `cloudflare-shims/*`, `sanitizeText` + `searchUtils` + `beforeSync` (`extractTextFromPageBlocks`) + `searchUtils.int.spec.ts`, `knip.json`, core utilities (`getURL`, `getDocument`, `getGlobals`, `getRedirects`, `clampPagination`, `deepMerge`, `generateMeta`, `generatePreviewPath`), `custom.scss` |
| **Refactor / Parameterize Before Reuse** | `src/payload.config.ts`, `src/plugins/index.ts`, `src/fields/defaultLexical.ts`, `getMediaUrl.ts`, `r2Client.ts`, `generatePreviewPath.ts`, `CategoriesCell`, `SeoLivePreview`, `BeforeDashboard`, `AdminMobileNav`, `BeforeLogin`/`AfterLogin`/`Logo`/`Icon`, `custom.scss`, `globals.css`, `next.config.ts`, `wrangler.jsonc`, `scripts/patch-cf-windows-handler.mjs`, `Posts` slug strategy (`date-id` vs `title-slug`) |
| **Package as Optional Modules (`src/modules/`)** | `videos` (`Videos`, `VideoSeries`, `hlsParser`, `hlsUpload`, `videoHlsMatcher` + `videoHlsMatcher.int.spec.ts`, `VideoSourceField`, `VideoBulkUpload`, `src/videos/*` incl. `watchHistory.ts` & `UpNextVideoList.tsx`, `workers/mp4-remux`), `audio` (`Audio`, `AudioProvider`), `galleries` (`Galleries`), `books` (`Books`, `LibraryCategories`, `BookSortView`, `BookSortBoard`, `reorder`), `content-bundles` (`ContentBundles`, `contentLinks.ts`, `LinkedContentPanel`, `revalidateBundle`), `micro-posts` (generalized `Tweets`), `arabic-editorial` (`hijriDate`, `enhanceArabicTypography`, `TocEditor`, Basmala SEO check) |
| **Make Configurable (`site.config.ts` & `.env`)** | Site name/domain/tagline, language & direction (`ar`/`rtl` vs `en`/`ltr`), timezone, primary brand color & logos, enabled modules, `Posts` slug strategy, `R2_PUBLIC_URL`, `CF_TRANSFORM_ZONE`, `PAYLOAD_SECRET`, `CRON_SECRET`, `PREVIEW_SECRET`, D1 database ID |
| **Leave Exclusively in `payload-core` (Remove from Starter)** | `onInit` raw SQL table creators & Video #15 patch, `init*Database.ts`, `initSearchSchema.ts`, `applyVideoCovers.ts`, `cleanupForeignWefaqPosts.ts`, `videoSchemaStatements.ts`, `videoSeedStatements.ts`, `stripWordpressUrls.ts`, `/init-video-schema`, `/sync-video-covers`, `/cleanup-foreign-wefaq-posts`, `/cleanup-orphaned-search`, hardcoded fallback secrets (`'almuqawim-secret-fallback-preview-2026'`, `'almuqawim-preview-secret-2026'`), `LEGACY_AUDIO_POST_CATEGORY_ID` (`21`) / `LEGACY_GALLERY_POST_CATEGORY_ID` (`22`), Al-Muqawim blocks (`ShuhadaaBlock`, `PersianSoundCloudBlock`, `PositionsAndTweetsBlock`, `LessonsBlock`, `OpinionBlock`, `InfographicsBlock`, `TriColumnBlock`), ~140 one-off scripts in `scripts/` (incl. 2024/2025 sync & `sync-remote-search-index.py`), root `.html`/`.json`/`.db` dumps, `backups/`, `tmp/`, files already deleted in `knip` cleanup, stale `Dockerfile` & `docker-compose.yml` |

---

## 2. Step-by-Step Phased Extraction Plan

### Phase A — Clean Workspace Initialization & Artifact Purge
1. **Scaffold Base Files:** Copy `package.json`, `tsconfig.json`, `eslint.config.mjs`, `.prettierrc.json`, `.editorconfig`, `.npmrc`, `.gitignore`, `knip.json`, `postcss.config.js`, `tailwind.config.mjs`, `vitest.config.mts`, `vitest.setup.ts`, `playwright.config.ts`, `next-sitemap.config.cjs`, `redirects.ts`, `open-next.config.ts`, `components.json`, and `src/` from `payload-core` into `payload-reusablekit` (excluding `node_modules/`, `.next/`, `.wrangler/`, `backups/`, `tmp/`, `*.db`, root `*.html` and `*.json` data dumps, and preserving the `knip` dead-code deletions). *(Recommended: commit the pending `knip` cleanup in `payload-core` first so `HEAD` matches the lean tree, though Phase A only reads from `payload-core`.)*
2. **Copy Selective Scripts Only:** Copy **only** the 6 reusable infrastructure scripts (`cf-wrangler-deploy.mjs`, `cloudflare-or-next-build.mjs`, `configure-r2-cors.ts`, `patch-cf-windows-handler.mjs`, `strip-local-media-from-cf-assets.mjs`, and optionally `build-logo-assets.mjs` / `generate-og-image.mjs`). Do **not** copy the ~140 one-off WordPress/Turso/video/search migration scripts.
3. **Clean `package.json` & `.env.example`:**
   - Remove one-off npm scripts (`import:wp`, `import:wp:resilient`, `db:pull`, `upload:hls`) from `package.json` while retaining `"knip": "knip"`.
   - Evaluate and remove unused `@libsql/client`, `@libsql/core`, `@libsql/hrana-client` and `include-libsql-in-next-trace.mjs` if purely targeting Cloudflare D1 (or document cleanly if kept for optional Turso).
   - Rewrite `.env.example` accurately for `PAYLOAD_SECRET`, `CRON_SECRET`, `PREVIEW_SECRET`, `NEXT_PUBLIC_SERVER_URL`, `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL`, `NEXT_PUBLIC_R2_PUBLIC_URL`, `NEXT_PUBLIC_ENABLE_CF_TRANSFORMS`, `REMUX_WORKER_URL`.
4. **Install Dependencies:** Run `pnpm install` in `payload-reusablekit`.

### Phase B — Central Configuration & Security Hardening
1. **Create `src/config/site.config.ts` & `src/config/env.ts`:**
   - Define `SiteConfig` holding neutral starter defaults (`"Payload Reusable Kit"`, `localhost:3000`, `en`/`ltr` or selectable `ar`/`rtl`, neutral primary color, all optional modules cleanly configurable).
   - Add startup validation in `env.ts` ensuring `PAYLOAD_SECRET` is present in production (throwing rather than falling back to `'almuqawim-secret-fallback-preview-2026'`).
2. **Clean Secrets & Hardcoded Domains:**
   - Remove `'almuqawim-secret-fallback-preview-2026'` from `payload.config.ts` & `wrangler.jsonc`, and remove `'almuqawim-preview-secret-2026'` from `wrangler.jsonc`.
   - Parameterize `src/core/storage/getMediaUrl.ts`: remove `media.almuqawim.net` and `https://almuqawim.net`; fallback to `/api/media/file/<filename>` when `NEXT_PUBLIC_R2_PUBLIC_URL` is unset.
   - Parameterize `src/core/storage/r2Client.ts`: throw explicit config error if R2 env vars are missing; remove `'https://media.almuqawim.net'` and `'my-payload-media'` fallbacks.
   - Update `next.config.ts`: remove hardcoded `'media.almuqawim.net'` from `images.remotePatterns`, relying solely on `NEXT_PUBLIC_SERVER_URL`, `R2_PUBLIC_URL`, and `*.r2.dev`.
3. **Fix Windows OpenNext Patcher:**
   - Update `scripts/patch-cf-windows-handler.mjs` line 8 to derive the project path dynamically from `path.resolve('.').replaceAll('\\', '/')` instead of the hardcoded `D:/DEV/payload-core` regex.

### Phase C — Core `payload.config.ts` & Clean Migrations
1. **Strip Legacy `onInit` & Maintenance Routes:**
   - Remove `onInit` raw SQL checks (`initVideoDatabase`, `applyVideoCovers`, `initSearchSchema`, Video #15 update, `cleanupForeignWefaqPosts`) and delete those utility files from `payload-reusablekit`.
   - Remove `/cleanup-orphaned-search`, `/init-video-schema`, `/sync-video-covers`, and `/cleanup-foreign-wefaq-posts` endpoints.
2. **Dynamic `/api/dashboard-stats` & `modules.registry.ts`:**
   - Create `src/core/endpoints/dashboardStats.ts` that queries active dashboard collections registered in `modules.registry.ts`.
3. **Refactor `src/plugins/index.ts`:**
   - Read `siteTitle` from `siteConfig.identity.name`.
   - Resolve `searchPlugin.collections` and `redirectsPlugin.collections` dynamically from active collections.
   - Parameterize `s3Storage` `generateFileURL` via `getMediaUrl` / `R2_PUBLIC_URL` without hardcoded domain fallbacks.
4. **Reset Migrations:**
   - Clear `payload-core`'s 8 historical migration files in `src/migrations/` and generate a clean baseline Drizzle migration once Phases D–E schemas stabilize.

### Phase D — Core Collections, Access & Admin UI Parameterization
1. **Harden RBAC (`src/core/access/`):**
   - Replace `(user as any)?.role || 'admin'` with fail-closed role checking (`'author'` or `false`).
2. **Parameterize Base Collections & Globals:**
   - Move `adminListTranslations` to `src/core/i18n/ar.ts` and add `en.ts`.
   - Update `Posts` to support `siteConfig.features.postSlugStrategy` (`'title-slug'` default vs `'date-id'` optional), remove `wpPostId`, and dynamically attach `contentBundle` / `join` fields only when `contentBundles` / media modules are active.
   - Update `Categories` to attach `tweets` join & count only when `microPosts` module is enabled.
   - Update `Header` & `Footer` defaults to read from `siteConfig` and strip legacy `displayCategories` fallback fields.
3. **Parameterize Core Admin Components:**
   - Refactor `BeforeDashboard` and `AdminMobileNav` to render dynamically from `siteConfig` + active modules (eliminating hardcoded `مركز المقاوم` text and hardcoded 11 collection routes).
   - Remove `PRESEEDED_CATEGORIES` (`8..30`, `lib-1..4`) from `CategoriesCell`.
   - Consolidate `PostStatsFilter`, `VideoStatsFilter`, `TweetStatsFilter`, and `ContentStatsFilter` into one generic `CollectionStatsFilter`.
   - Parameterize `SeoLivePreview` (`siteConfig.identity.name/domain`, optional Basmala rule), `BeforeLogin`, `AfterLogin`, `Logo`, `Icon`, `AdminPwa`.
   - Parameterize `src/app/(payload)/custom.scss` using CSS variables (`--theme-brand-500/600/700`) and wrap RTL rules under `[dir='rtl']` so both LTR and RTL admin panels render cleanly.

### Phase E — Optional Module Packaging (`src/modules/`)
1. Extract each optional capability into a self-contained folder under `src/modules/` exporting a `StarterModule` descriptor (including `previewRoutes` for dynamic `generatePreviewPath`):
   - `src/modules/videos/` (`Videos`, `VideoSeries`, `VideoSourceField`, `VideoBulkUpload`, `hlsParser`, `hlsUpload`, `videoHlsMatcher` + `videoHlsMatcher.int.spec.ts`, `src/videos/*` incl. `watchHistory.ts` & `UpNextVideoList.tsx`, `download`, `replaceHls`).
   - `src/modules/audio/` (`Audio`, `AudioProvider` dock, remove hardcoded speaker default).
   - `src/modules/galleries/` (`Galleries`, `ImageLightbox`).
   - `src/modules/books/` (`Books`, `LibraryCategories`, `BookSortView`, `BookSortBoard`, `reorder` endpoint).
   - `src/modules/content-bundles/` (`ContentBundles`, `contentLinks.ts` with generic stop-words, `LinkedContentPanel`, `revalidateBundle`).
   - `src/modules/micro-posts/` (generalized `Tweets`, removing `@AyatollahQassim` and category ID `32` fallback).
   - `src/modules/arabic-editorial/` (`hijriDate`, `enhanceArabicTypography`, `buildToc`, `TocEditor` without IDs `1696/1691/1647`).
2. Clean `src/search/searchUtils.ts` and `src/search/beforeSync.ts`: remove Al-Wefaq IDs `1..7`, `8`, and legacy post exclusion IDs `'21'` / `'22'` (`LEGACY_AUDIO_POST_CATEGORY_ID`, `LEGACY_GALLERY_POST_CATEGORY_ID`, `isExcludedSearchPost`), using `siteConfig.search.ignoredCategoryIds` instead; retain `extractTextFromPageBlocks`, `dedupeSearchResults`, `matchesSearchTypeFilter`, and `searchUtils.int.spec.ts` (stripped of Al-Muqawim-specific ID `'21'` assertions); separate generic search scoring from optional Arabic morphology (`sanitizeText.ts`).

### Phase F — Frontend Shell & Block Library Decoupling
1. Remove Al-Muqawim-specific blocks (`ShuhadaaBlock`, `PersianSoundCloudBlock`, `PositionsAndTweetsBlock`, `LessonsBlock`, `OpinionBlock`, `InfographicsBlock`, `TriColumnBlock`) from the starter.
2. Place core Payload blocks (`Content`, `MediaBlock`, `CallToAction`, `ArchiveBlock`, `FormBlock`, `Banner`, `Code`) in `src/blocks/core/` and keep configurable multi-style blocks (`HeroSlider`, `PostSlider`, `PostsBlock`, `FeaturedGrid`, `StatsBlock`, `TickerBlock`) in `src/blocks/portal/`.
3. Replace hardcoded `#6a0000` colors, Arabic-only strings, and `dir="rtl"` in `src/app/(frontend)/layout.tsx`, `globals.css`, `not-found.tsx`, `error.tsx`, and `generateMeta.ts` with `siteConfig` and semantic CSS variables (`--primary`, `--background`, `--foreground`).
4. Strip Al-Muqawim-specific frontend routes (`/books`, `/audio`, `/galleries`, `/videos`, `/tweets`) out of `src/app/(frontend)/` into optional route templates linked to `src/modules/` so the default starter frontend stays lean.

### Phase G — Agent Skills & Rules Installation
1. Author `AGENTS.md`, `.agents/rules/*.md`, and the 9 specialized skills in `.agents/skills/` as detailed in [`AGENT-SKILLS-PLAN.md`](./AGENT-SKILLS-PLAN.md).
2. Retain the existing `payload`, `ui-ux-pro-max`, `unslop`, and `impeccable` skills in `.agents/skills/`.

---

## 3. Verification & Acceptance Testing Plan

### 3.1 Verify Original Application (`C:\Users\Admin\Desktop\DEV\payload-core`) Remains Untouched
After every extraction phase, run read-only checks on `payload-core`:
```powershell
git -C C:\Users\Admin\Desktop\DEV\payload-core status
pnpm --dir C:\Users\Admin\Desktop\DEV\payload-core test:int
pnpm --dir C:\Users\Admin\Desktop\DEV\payload-core run build:next
```
**Pass Criteria:** Zero modified/deleted tracked files in `payload-core`; all Vitest suites and Next.js build continue passing identically.

### 3.2 Verify `payload-reusablekit` Baseline Integrity
Inside `C:\Users\Admin\Desktop\DEV\payload-reusablekit`:
1. **Static & Type Checks:**
   ```powershell
   pnpm generate:types
   pnpm generate:importmap
   pnpm exec tsc --noEmit
   pnpm lint
   pnpm knip
   ```
2. **Unit & Integration Tests:**
   ```powershell
   pnpm test:int
   ```
   Verify all `r2DirectUpload`, `searchUtils`, `videoHlsMatcher` (when `videos` module is enabled), RBAC access tests (including fail-closed missing-role tests), and dynamic `/api/dashboard-stats` tests pass.
3. **Edge Build Verification (Cloudflare Workers):**
   ```powershell
   pnpm exec opennextjs-cloudflare build
   node scripts/strip-local-media-from-cf-assets.mjs
   node scripts/patch-cf-windows-handler.mjs
   ```
   Verify `patch-cf-windows-handler.mjs` resolves the current workspace path cleanly with zero `D:/DEV/payload-core` references and no `sharp`/`drizzle-kit` runtime errors.
4. **Hardcoding Scan:**
   Run a ripgrep audit across `payload-reusablekit/src`, `wrangler.jsonc`, and `scripts/` confirming **zero occurrences** of `almuqawim`, `Al-Muqawim`, `المقاوم`, `عيسى أحمد قاسم`, `almuqawim-secret-fallback`, `almuqawim-preview-secret`, `AyatollahQassim`, `FOREIGN_WEFAQ`, `LEGACY_AUDIO_POST`, `hodaalquran`, or `D:/DEV/payload-core` (outside optional docs/tests).

### 3.3 End-to-End Acceptance Test: Building an Independent Second Application
To prove true reusability, create a temporary test clone (e.g., `acme-tech-portal`) from `payload-reusablekit` with **completely opposite settings**:
1. **Configuration:** Set `locale.direction = 'ltr'`, `locale.defaultLanguage = 'en'`, `branding.primaryColor = '#0f4c81'` (Classic Navy Blue), `features.postSlugStrategy = 'title-slug'`, enable `videos` + `books` modules, disable `arabicEditorial` + `microPosts`.
2. **Database & Seed:** Initialize a fresh local D1 database via Drizzle migrations (`pnpm payload migrate`), create an initial admin user, and verify `/admin` renders cleanly in **LTR English** with the Navy Blue theme, showing only active collections (`Posts`, `Pages`, `Categories`, `Books`, `LibraryCategories`, `Videos`, `VideoSeries`, `Media`, `Users`).
3. **Custom Frontend & Schema Test:** Add one new project-specific collection (e.g., `CaseStudies`) and a custom hero/card frontend design in `src/app/(frontend)/`, verify:
   - `/admin` dashboard stats, navigation, and `Ctrl+K` Command Palette automatically reflect `CaseStudies` without editing core admin components.
   - Media upload works locally without R2 env vars (`filesRequiredOnCreate` + `/api/media/file/` fallback) and multipart presigning initiates cleanly when mock/dev R2 env vars are provided.
   - `GET /api/search` indexes and returns `Posts`, `Books`, `Videos`, and `CaseStudies` with zero Al-Muqawim artifacts.
   - Playwright E2E passes (`pnpm test:e2e`).
