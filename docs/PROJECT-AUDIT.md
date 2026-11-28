# Project Audit: `payload-core`

**Source Repository:** `C:\Users\Admin\Desktop\DEV\payload-core`  
**Audit Date:** 2026-11-28 *(Synced through commit `64a9ea0` + working-tree `knip` cleanup)*  
**Audit Scope:** Strictly read-only architectural inspection across Payload configuration, collections/globals, custom admin UI, hooks, access control, plugins, endpoints, media/R2/HLS upload pipeline, Cloudflare Workers & D1 database layer, Next.js App Router frontend, Tailwind v4 design system, utilities, build/deploy pipeline, and repository hygiene.

> [!NOTE]
> Every finding in this report is based on direct file inspection of `payload-core`. Verified facts (file paths, line numbers, symbols, behaviors) are distinguished from architectural inferences and recommendations.

---

## 1. Executive Summary & Application Profile

`payload-core` is a production Payload CMS v3 + Next.js 16 application originally built for **Al-Muqawim Center for Culture & Media** (`مركز المقاوم للثقافة والإعلام` / `almuqawim.net` — the official website of Ayatollah Sheikh Isa Ahmed Qassim).

While its root `package.json` still bears the template description (`"Website template for Payload"`), the codebase has evolved substantially beyond the official Payload Website Template into a **Cloudflare-native, Arabic RTL digital archive and media publishing platform** featuring:

- **Edge-first deployment** on Cloudflare Workers via `@opennextjs/cloudflare` (`1.20.6`), Cloudflare D1 (`@payloadcms/db-d1-sqlite`), and Cloudflare R2 (`@payloadcms/storage-s3`).
- **Custom Direct-to-R2 Upload & Resumable Multipart Engine** supporting files up to **10 GB** with XHR stall/straggler watchdogs, batch presigned URLs, duplicate prechecks, `localStorage` resume sessions, and **Single-File Byte-Range HLS** package uploads.
- **Dedicated Companion Worker** (`workers/mp4-remux`) that assembles progressive downloadable MP4s on-the-fly from Single-File HLS MP4 tracks using `.remux.bin` sidecar headers.
- **Cross-Media Content Bundling ("Linked Media Hub")** via `content-bundles` and `contentLinks.ts` endpoints linking Posts, Videos, Audio, Galleries, and Books together with Arabic title/date similarity suggestions.
- **Deeply Customized Arabic RTL Admin Experience** (`custom.scss` at 1,993 lines, custom dashboard, command palette `Ctrl+K`, mobile bottom navigation bar, PWA install card, batch-cached table cells, custom media picker/library, and live SEO/TOC previews).
- **Advanced Arabic Search Engine** built atop `@payloadcms/plugin-search` with diacritic/hamza/affix normalization, multi-token `LIKE` queries tuned for D1 parameter limits, and relevance/proximity scoring.

### Technology Stack Inventory ([`package.json`](file:///C:/Users/Admin/Desktop/DEV/payload-core/package.json))

| Layer | Package / Tool | Version | Notes |
| :--- | :--- | :--- | :--- |
| **CMS Core** | `payload` | `3.86.0` | Next.js native Payload v3 |
| **Framework** | `next`, `react`, `react-dom` | `16.2.6`, `19.2.6` | App Router (`(frontend)` + `(payload)` route groups) |
| **Database** | `@payloadcms/db-d1-sqlite` | `3.86.0` | Cloudflare D1 binding (`D1`), Drizzle ORM |
| **Legacy DB Deps** | `@payloadcms/db-sqlite`, `@libsql/client`, `@libsql/core`, `@libsql/hrana-client` | `3.86.0` / `0.14.0` | Residual Turso/libSQL tracing & shims still present |
| **Storage** | `@payloadcms/storage-s3`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` | `3.86.0` / `^3.1164.0` | S3 adapter + custom R2 direct multipart signing |
| **Edge Runtime** | `@opennextjs/cloudflare`, `wrangler` | `^1.20.6`, `^4.141.0` | OpenNext Workers build & Wrangler platform proxy |
| **Rich Text** | `@payloadcms/richtext-lexical` | `3.86.0` | Lexical editor + custom Arabic typography post-processor |
| **Plugins** | `plugin-form-builder`, `plugin-nested-docs`, `plugin-redirects`, `plugin-search`, `plugin-seo` | `3.86.0` | All 5 official Payload plugins configured |
| **Styling** | `tailwindcss`, `@tailwindcss/postcss`, `@tailwindcss/typography`, `tw-animate-css` | `^4.1.18` | Tailwind v4 CSS-first config + SCSS for Payload Admin |
| **Media / UI** | `@vidstack/react`, `hls.js`, `@dnd-kit/*`, `lucide-react`, `sharp` | Various | Vidstack HLS player, DnD book sorting, Node-only `sharp` |
| **Testing & Hygiene** | `vitest`, `@playwright/test`, `jsdom`, `knip` | `4.0.18`, `1.58.2`, `^6.49.0` | 4 Vitest specs (`tests/int`), Playwright E2E (`tests/e2e`), & uncommitted `knip` dead-code config |

---

## 2. High-Level Architecture & Dependency Map

```mermaid
flowchart TB
    subgraph Client["Browser / Next.js App Router"]
        FE["Frontend Pages & 23 Blocks\nsrc/app/(frontend)/ & src/blocks/"]
        AdminUI["Customized RTL Admin UI\nsrc/components/ & custom.scss"]
        R2Uploader["Direct-to-R2 & HLS Uploader\nr2DirectUpload.ts & hlsUpload/"]
    end

    subgraph NextWorker["OpenNext Cloudflare Worker (src/payload.config.ts)"]
        PayloadCore["Payload 3.86.0 Core\n13 Collections + 2 Globals"]
        CustomAPI["Custom Endpoints\n/dashboard-stats, /content-links/*,\n/media/multipart/*, /videos/*, /books/reorder"]
        SearchEngine["Arabic Search API\nsrc/app/(frontend)/api/search/route.ts"]
        Plugins["5 Payload Plugins + s3Storage"]
    end

    subgraph EdgeInfra["Cloudflare Infrastructure"]
        D1[("Cloudflare D1 SQLite\nbinding: D1")]
        R2[("Cloudflare R2 Bucket\nmedia.almuqawim.net")]
        RemuxWorker["MP4 Remux Worker\nworkers/mp4-remux"]
    end

    FE -->|Payload Local API| PayloadCore
    FE -->|REST API| SearchEngine
    AdminUI -->|Payload REST + Custom APIs| CustomAPI
    R2Uploader -->|1. Presign Parts| CustomAPI
    R2Uploader -->|2. Direct PUT Parts| R2
    R2Uploader -->|3. Complete & Register| CustomAPI
    PayloadCore --> D1
    Plugins --> R2
    FE -->|Download HLS as Progressive MP4| RemuxWorker
    RemuxWorker -->|64MB Range Reads + .remux.bin| R2
```

---

## 3. Payload Core Configuration Audit ([`src/payload.config.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/payload.config.ts))

`src/payload.config.ts` is **949 lines long** and mixes universal configuration with project-specific runtime maintenance and hardcoded secrets.

### 3.1 Localization (`i18n`) (Lines 53–252)
- Sets `ar` (`payload/i18n/ar`) as the only `supportedLanguages` entry and `fallbackLanguage: 'ar'`.
- Defines a custom `adminListTranslations` dictionary (lines 53–243) overriding Arabic labels across `general`, `authentication`, `version`, `upload`, `fields`, `folder`, `validation`, `error`, `plugin-seo`, and `plugin-redirects`, cast as `any` on line 250.

### 3.2 Sharp & Cloudflare Context Resolution (Lines 34–51, 888–905)
- **Sharp Isolation (Line 37):** Uses `isCloudflareWorkers()` to avoid importing `sharp` inside Worker bundles:
  ```ts
  const sharp = isCloudflareWorkers() ? undefined : (await import('./utilities/loadSharp.node')).default
  ```
- **D1 Binding Resolution (Lines 48–51, 706–710):** In Worker/production (`isWorker || isProduction`), acquires Cloudflare context via `getCloudflareContext({ async: true })`. In local development, invokes `getPlatformProxy` from `wrangler` (`getCloudflareContextFromWrangler()`, lines 888–905) and caches the promise on `globalThis.__payloadCfContextPromise`.
- **Database Push Guard (Line 708):** `push: !isWorker && process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_ENABLE_PUSH === '1'`.

### 3.3 Admin Panel & Meta Configuration (Lines 253–317)
- **Injected Global Admin Components:**
  - `beforeLogin`: `['@/components/BeforeLogin']`
  - `afterLogin`: `['@/components/AfterLogin']`
  - `beforeDashboard`: `['@/components/BeforeDashboard']`
  - `providers`: `['@/components/AdminPwa', '@/components/AdminMobileNav']`
  - `graphics`: `Logo: '@/components/Logo/Logo'`, `Icon: '@/components/Logo/Icon'`
- **Admin Meta:** Hardcodes `titleSuffix: ' | لوحة التحكم - مركز المقاوم'`, `manifest: '/admin.webmanifest'`, Apple Web App config (`title: 'لوحة التحكم'`), and Arabic live preview breakpoints (`mobile` 375x667, `tablet` 768x1024, `desktop` 1440x900).

### 3.4 Root Custom Endpoints (Lines 318–703)

| Endpoint | Method | Auth | Purpose & Coupling |
| :--- | :--- | :--- | :--- |
| `/api/dashboard-stats` | `GET` | `req.user` | Runs **28 parallel queries** (`count` + `find` limit 5) across 11 hardcoded collections (`posts`, `tweets`, `books`, `videos`, `video-series`, `audio`, `galleries`, `content-bundles`, `media`, `categories`, `pages`). |
| `/api/cleanup-orphaned-search` | `GET` | `req.user` or `CRON_SECRET` | Executes raw `d1.exec(...)` deleting `search` rows outside the 8 allowed collections, drafts, `pages` `home`, legacy audio posts (`legacy_post_id` / category `21`), and category IDs `'1'..'7'`. |
| `/api/init-video-schema` | `GET` | `req.user` or secret | Runs `initVideoDatabase(d1, { force, seed })` to create tables and seed video rows. |
| `/api/sync-video-covers` | `GET` | `req.user` or secret | Runs `applyVideoCovers(d1)` inserting hardcoded R2 cover URLs (`media` IDs 6631+). |
| `/api/cleanup-foreign-wefaq-posts` | `GET` | `req.user` or secret | Runs `cleanupForeignWefaqPosts(d1, { dryRun })` purging 22 specific post/media IDs. |
| `/api/content-links/*` | `GET`/`POST`/`PATCH` | `req.user` | Mounted via `...contentLinkEndpoints` (`src/endpoints/contentLinks.ts`) for cross-collection bundle linking. |

> [!CAUTION]
> **Critical Security Finding — Hardcoded Fallback Secrets (`src/payload.config.ts` & `wrangler.jsonc`):**  
> The literal string `'almuqawim-secret-fallback-preview-2026'` is hardcoded as a fallback authorization token on **lines 622, 663, and 701** (allowing unauthenticated `?secret=almuqawim-secret-fallback-preview-2026` access to destructive/maintenance endpoints `/init-video-schema`, `/sync-video-covers`, and `/cleanup-foreign-wefaq-posts`), AND as the JWT encryption fallback `secret` on **line 741**, AND inside [`wrangler.jsonc`](file:///C:/Users/Admin/Desktop/DEV/payload-core/wrangler.jsonc#L58-L59) alongside `"PREVIEW_SECRET": "almuqawim-preview-secret-2026"`. Neither fallback may exist in a reusable foundation.

### 3.5 `onInit` Startup Maintenance Hook (Lines 764–928)
On Worker cold start (`__payloadD1OnInitDone`), `onInit` directly accesses `cloudflare.env.D1` and executes:
1. Checks if `_videos_v` exists; if not, runs `initVideoDatabase(d1, { seed: true })`; otherwise runs `ensureVideoHlsColumns(d1)`.
2. Counts `videos WHERE thumbnail_id IS NOT NULL`; if `< 80`, runs `applyVideoCovers(d1)`.
3. Runs `initTweetsDatabase(d1)`, `initAudioDatabase(d1)`, `initGalleriesDatabase(d1)`, `initContentBundlesDatabase(d1)`, and `initSearchSchema(d1)` (`src/utilities/initSearchSchema.ts` adding `search_rels` foreign-key columns) via raw `CREATE TABLE IF NOT EXISTS` and `ALTER TABLE` statements bypassing Payload migrations.
4. **Hardcoded Data Patch (Lines 888–902):** Updates `videos` and `_videos_v` where `id = 15` to set its 2019 publication & Hijri dates.
5. **Hardcoded Data Purge (Lines 904–923):** Checks if any of `FOREIGN_WEFAQ_POST_IDS` exist in `posts` and auto-deletes them.

**Architectural Assessment:** These `onInit` checks evolved as production hotfixes to circumvent D1 migration friction when adding new collections, but they tightly couple application boot to specific tables, IDs, and historical WordPress import cleanup.

---

## 4. Collections & Globals Inventory

`payload-core` registers **13 collections** and **2 globals** in [`src/payload.config.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/payload.config.ts#L711-L713).

### 4.1 Collections Summary

| Collection Slug | Config Path | Drafts / Versions | Custom Admin UI | Custom Endpoints | Primary Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `users` | `src/collections/Users/index.ts` | No | — | — | Auth (email or username), RBAC (`admin`, `editor`, `author`) with `saveToJWT: true` |
| `media` | `src/collections/Media.ts` | No | `MediaListView`, `MediaEditUpload` | 13 endpoints (`stats`, `check-duplicate*`, `multipart/*`, `folders`, `create-folder`, `bulk-*`) | Media library with `folders: true`, direct-to-R2 multipart & HLS signing |
| `pages` | `src/collections/Pages/index.ts` | Yes (autosave 100ms, scheduled) | `MediaPickerField` | — | Page builder hosting **23 blocks** + hero + SEO tab + Live Preview |
| `posts` | `src/collections/Posts/index.ts` | Yes (autosave 100ms, scheduled) | `PostStatsFilter`, `TocEditor`, `LinkedContentPanel`, `SeoLivePreview`, `MediaPickerField`, `TitleCell`, `ThumbnailCell`, `CategoriesCell`, `ConnectionsCell`, `DateCell`, `StatusBadgeCell` | `GET /api/posts/stats` | Articles/news/sermons with canonical `YYYY/MM/DD/{id}` slug, `legacySlug`, `wpPostId`, `contentBundle`, join fields |
| `categories` | `src/collections/Categories/index.ts` | No | `MediaPickerField` | — | Hierarchical taxonomy (`nestedDocsPlugin`), virtual `postCount`, `layout` (`default`/`magazine`/`hub`), `customPage` override |
| `books` | `src/collections/Books/index.ts` | No (`livePreview` enabled) | `BookSortView`, `LinkedContentPanel`, `MediaPickerField`, TableCells | `POST /api/books/reorder` | Digital books (PDF + page preview images + `displayOrder` drag-and-drop board) |
| `libraryCategories` | `src/collections/LibraryCategories/index.ts` | No | — | — | Flat taxonomy dedicated to `books` |
| `videos` | `src/collections/Videos/index.ts` | Yes (autosave 100ms, scheduled, `livePreview`) | `VideoStatsFilter`, `VideoBulkUpload`, `VideoSourceField`, `LinkedContentPanel`, `MediaPickerField`, TableCells | 6 endpoints (`stats`, `download`, `match-hls`, `hls-preflight`, `replace-hls`, `cleanup-old-source`) | Video library supporting Single-File HLS, single MP4, and external YouTube; chapters, transcript, Hijri dates, occasions |
| `video-series` | `src/collections/VideoSeries/index.ts` | Yes (autosave 100ms, scheduled, `livePreview`) | `MediaPickerField`, TableCells | — | Playlists/series for `videos` with virtual `totalEpisodes` and `videos` join |
| `audio` | `src/collections/Audio/index.ts` | Yes (autosave 100ms, scheduled, `livePreview`) | `AudioStatsFilter` (wraps `ContentStatsFilter`), `LinkedContentPanel`, `MediaPickerField`, TableCells | `GET /api/audio/stats` | Audio library with chapters, transcript, Hijri dates, default speaker (`سماحة آية الله الشيخ عيسى أحمد قاسم`) |
| `galleries` | `src/collections/Galleries/index.ts` | Yes (autosave 100ms, scheduled, `livePreview`) | `GalleriesStatsFilter` (wraps `ContentStatsFilter`), `LinkedContentPanel`, `MediaPickerField`, TableCells | `GET /api/galleries/stats` | Photo coverages (`photos` array, auto `photoCount`, `coverageType`, `location`, Hijri dates) |
| `tweets` | `src/collections/Tweets/index.ts` | Yes (autosave 100ms) | `TweetStatsFilter`, `TweetComposerField`, TableCells | `GET /api/tweets/stats` | Micro-posts / tweets with live `@AyatollahQassim` preview & auto category fallback (`id: 32`) |
| `content-bundles` | `src/collections/ContentBundles/index.ts` | No | `TitleCell`, `ConnectionsCell`, `DateCell` | Via `/api/content-links/*` | Event/topic hub joining `posts`, `videos`, `audio`, `galleries`, and `books` |

### 4.2 Globals Summary

- **`Header` ([`src/Header/config.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/Header/config.ts)):** 3-tab global managing:
  1. Visual Identity (`logo`, `logoTitle` defaulting to `'مركز المقاوم . للثقافة والإعلام'`, `logoSubtitle`, `showDate`).
  2. Social Links & Top Bar (`socialLinks` across 9 platforms, `showTopBar`, `showSearch`, `searchPlaceholder`, `showThemeToggle`).
  3. Navigation (`showHomeTab`, `homeLabel`, `stickyNav`, `navItems` supporting `category` / `page` / `custom` items with `auto` / `manual` / `none` subcategory modes using custom `CategoryTreeField` and validation/normalization hooks in `src/Header/navigationAdmin.ts`). Also retains legacy fallback `displayCategories` / `categories`.
- **`Footer` ([`src/Footer/config.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/Footer/config.ts)):** Simple `navItems` array (max 6) with `link({ appearances: false })` and `revalidateFooter`.

---

## 5. Hooks, Access Control & Plugins Audit

### 5.1 Access Control (`src/access/`)
Six concise helpers enforce RBAC across collections:
- `anyone.ts`: `() => true`
- `authenticated.ts`: `({ req: { user } }) => Boolean(user)`
- `authenticatedOrPublished.ts`: Returns `true` if `user` exists, else `{ _status: { equals: 'published' } }`.
- `isAdmin.ts`: `isAdmin` and `isAdminFieldLevel`.
- `isAdminOrEditor.ts`: Allows `'admin'` or `'editor'`.
- `isAdminOrSelf.ts`: Returns `true` for `'admin'`, else `{ id: { equals: user.id } }`.

> [!WARNING]
> **Verified Role Fallback Caveat:** `isAdmin.ts`, `isAdminOrEditor.ts`, `isAdminOrSelf.ts`, and `foldersAndBulk.ts` all compute `const role = (user as any)?.role || 'admin'`. Any authenticated user document whose `role` column is `null` or missing is silently treated as `'admin'`. For a reusable kit, failing closed (`|| 'author'` or `false`) is safer once seeded users have explicit roles.

### 5.2 Collection & Global Hooks
- **Cross-Collection Revalidation:** `revalidatePost`, `revalidatePage`, `revalidateCategory`, `revalidateBook`, `revalidateVideo`, `revalidateSeries`, `revalidateAudio`, `revalidateGallery`, `revalidateHeader`, `revalidateFooter`, `revalidateRedirects`, and `revalidateBundleMembers`. Nearly all check `if (!req.context?.disableRevalidate)` to prevent loops or unnecessary invalidation during batch reorders/migrations.
- **Post Path Slug Normalization (`src/collections/Posts/hooks/ensurePostPathSlug.ts`):** Forces `posts.slug` to `YYYY/MM/DD/{id}` (using `Asia/Bahrain` timezone in `src/utilities/postPath.ts`). On create, temporarily stores `YYYY/MM/DD/pending` in `beforeChange`, then updates `slug` to include the generated DB `id` in `afterChange` while storing the prior slug in `legacySlug` or creating a `redirects` document.
- **Hijri Date & Duration Computation (`src/collections/Videos/hooks/computeVideoDates.ts`, `formatVideoDuration.ts`):** Shared across `Videos`, `Audio`, and `Galleries`. Converts Gregorian `publishedAt` via `Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'Asia/Bahrain' })` or parses Hijri dates embedded in Arabic titles (`hijriDate.ts`).
- **Meta Description Sanitization (`sanitizeMetaDescription.ts`):** Shared across `Posts`, `Books`, `Videos`, `VideoSeries`, `Audio`, and `Galleries` to decode HTML entities (`&nbsp;`, etc.) and collapse whitespace.
- **Tweet Auto-Population (`src/collections/Tweets/hooks/beforeChange.ts`):** Extracts first 8 words as title, generates `tweet-YYYYMMDD-rand` slug, and queries `categories` for `slug: 'tweets'` with a hardcoded fallback ID `[32]`.

### 5.3 Payload Plugins (`src/plugins/index.ts`)
1. **`redirectsPlugin`:** Enabled for `['pages', 'posts', 'books']`, Arabic field labels, `afterChange: [revalidateRedirects]`.
2. **`nestedDocsPlugin`:** Enabled for `['categories']`, builds breadcrumb URLs.
3. **`seoPlugin`:** Custom `generateTitle` (hardcodes `SITE_TITLE = 'الموقع الرسمي لسماحة آية الله الشيخ عيسى أحمد قاسم'`) and `generateURL` (duck-typing `breadcrumbs`, `audioFile`, `videoFile`/`duration`, `totalEpisodes`, `libraryCategories`/`bookFile`, `photos`/`coverageType`, `coverImage`, `content`, else `/${doc.slug}`).
4. **`formBuilderPlugin`:** Payment disabled; Arabic field overrides on `forms` and `form-submissions`.
5. **`searchPlugin`:** Indexes **8 collections**: `['posts', 'books', 'videos', 'video-series', 'audio', 'galleries', 'tweets', 'pages']` with `syncDrafts: false`, `deleteDrafts: true`, and `skipSync` skipping drafts, `pages` `home`, and `posts` matching `LEGACY_AUDIO_POST_CATEGORY_ID` (`'21'`). Custom `beforeSyncWithSearch` (`src/search/beforeSync.ts`, 422 lines) extracts plain text from Lexical JSON, Page layout blocks (`extractTextFromPageBlocks`), tweets (`TWEET_PLATFORM_LABELS`), audio/video chapters/transcripts, appends `normalizeArabic()` text after `\n\n`, resolves thumbnails, and filters foreign categories via `isIgnoredCategory()`.
6. **`s3Storage`:** Conditionally enabled when `process.env.R2_BUCKET` is set or during CLI `generate` commands, mapping `media` URLs via `R2_PUBLIC_URL || 'https://media.almuqawim.net'`.

---

## 6. Custom Admin Components & Styling Audit

All admin components live in `src/components/` (plus `src/Header/CategoryTreeField/` and `RowLabel.tsx` files) and are styled for Arabic RTL via `src/app/(payload)/custom.scss` (1,993 lines).

### 6.1 Global Shell & Navigation Customizations
- **`BeforeDashboard` (`src/components/BeforeDashboard/index.tsx`, 737 lines):** Completely replaces the default Payload dashboard cards (which `custom.scss` hides via `.dashboard:has(.before-dashboard) .dashboard__group { display: none !important }`). Fetches `/api/dashboard-stats`, renders 6 quick-create links, 8 KPI cards, a 5-tab recent items list, a recent content bundles panel, a 10-card platform directory, and brand copy (`مركز المقاوم للثقافة والإعلام`).
- **`AdminMobileNav` (`src/components/AdminMobileNav/index.tsx`, 1,083 lines):** Enforces `dir="rtl"` and `payload-lng=ar` cookie; portals a brand header into `.nav__scroll` and quick-search bar into `.app-header`; renders a `Ctrl+K`/`Cmd+K` Command Palette searching `/api/content-links/search`; injects a 5-slot phone bottom nav bar, quick-create bottom sheet, directory sheet, and mobile document section switcher; auto-collapses extra blocks on mobile. *Coupling:* Hardcodes `QUICK_ITEMS` for all `payload-core` collections and `مركز المقاوم` brand text.
- **`AdminPwa` (`src/components/AdminPwa/index.tsx`):** Dynamically injects `/admin.webmanifest`, Apple Web App meta tags, `#6a0000` theme color, and an Arabic PWA install/update banner using `@/components/PwaInstall/usePwaInstall` (the standalone `PwaInstall/index.tsx` component was removed in the `knip` dead-code cleanup).
- **`BeforeLogin` / `AfterLogin` / `Logo` / `Icon`:** Branded with `مركز المقاوم للثقافة والإعلام`, `almuqawim.net`, `/logo-full.png`, `/logo-white.png`, `/logo-icon.png`.
- **`custom.scss` (`src/app/(payload)/custom.scss`):** Loads Google Font `Cairo`, forces RTL globally across `.template-default` / `.template-minimal`, adds inline SVG data-URI sidebar icons matched by `[href*='/collections/...']`, styles a sticky document sidebar on `> 1024px`, and provides dark-mode & mobile drawer styling.

### 6.2 Rich Custom Field, View & Cell Components

| Component | Target | Technical Highlights & Coupling |
| :--- | :--- | :--- |
| **`MediaLibrary/*`** (`MediaGrid`, `MediaListView`, `MediaEditUpload`, `MediaPickerField`, `UploadProgressPanel`, `useMediaUploadQueue`) | `Media` list/edit + `upload` fields | High-value asset. Full-page media browser with folder tree, MIME tabs, grid/compact/table modes (`localStorage`), bulk delete/move, quick inspector, drag-drop multi-file upload queue (`useMediaUploadQueue`), and duplicate detection. Coupled only to `/api/media/*` endpoints and `r2DirectUpload.ts`. |
| **`VideoSourceField` & `VideoBulkUpload`** | `Videos` | Drag-drop Single-File HLS folder parser/uploader + single MP4 uploader + inline `hls.js` ABR preview player + bulk HLS folder-to-video matcher & sequential queue. Depends on `hlsUpload`, `hlsParser`, `videoHlsMatcher`, and `/api/videos/*`. |
| **`LinkedContentPanel`** | `Posts`, `Books`, `Videos`, `Audio`, `Galleries` | Displays current `contentBundle`, 5 media format counters, smart suggestions, cross-collection search, one-click link/unlink with undo, and inline `useDocumentDrawer` create/edit (`DocumentDrawerBridge`). Coupled to `FORMAT_ORDER` and `/api/content-links/*`. |
| **`TocEditor`** | `Posts` | Parses Lexical JSON via `enhanceArabicTypography`, allows toggling TOC visibility (`enabled`), subheadings (`includeSubheadings`), and per-heading labels/hidden flags persisted inside `content.root.toc` (avoiding DB schema changes). *Coupling:* Hardcodes IDs `1696, 1691, 1647` as default-enabled Friday preview sermons. |
| **`SeoLivePreview`** | `Posts` | Real-time SEO readiness score (0–100%), Google & Social card simulation, auto short-title generator, and Arabic Basmala detector/stripper (`بسم الله الرحمن الرحيم`). *Coupling:* Hardcodes `SITE_NAME`, `SITE_DOMAIN = 'almuqawim.net'`, and favicon glyph `'ق'`. |
| **`BookSortView` / `BookSortBoard`** | `Books` | `@dnd-kit/core` + `@dnd-kit/sortable` drag-and-drop reordering board with `LibraryCategory` filter pills and optimistic `POST /api/books/reorder`. |
| **`TweetComposerField`** | `Tweets` | Textarea with character/word counter, `« »` quote wrapper, and live X/Twitter preview card. *Coupling:* Hardcodes `@AyatollahQassim` and `'آية الله الشيخ عيسى أحمد قاسم'`. |
| **`CategoryTreeField`** | `Header` | Recursive searchable tree selector with `childrenOfSibling` dynamic filtering, reorderable chips (`↑`/`↓`), and module-level caching (`adminLookups.ts`). |
| **`*StatsFilter`** (`PostStatsFilter`, `VideoStatsFilter`, `ContentStatsFilter`, `TweetStatsFilter`) | Collection list headers | Clickable KPI filter pills above list tables updating `refineListData`. `ContentStatsFilter` is already parameterized (`collectionSlug`, labels) for `audio` and `galleries`. *(Unused `MediaStatsFilter` was deleted in the `knip` cleanup.)* |
| **`TableCells/*`** (`TitleCell`, `ThumbnailCell`, `StatusBadgeCell`, `CategoriesCell`, `ConnectionsCell`, `DateCell`) | Collection list columns | `ThumbnailCell` and `ConnectionsCell` implement a clever **30ms module-level batching flush** to turn N row fetches into 1 `where[id][in]` or `batch-summary` request. *Caveat:* `CategoriesCell` hardcodes `PRESEEDED_CATEGORIES` IDs `8..30` and `lib-1..4` from Al-Muqawim's DB. |

---

## 7. Media, Direct-to-R2, HLS & Companion Worker Infrastructure

This subsystem is one of `payload-core`'s strongest engineering assets:

1. **R2 S3 Client & Key Helpers ([`src/utilities/r2Client.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/utilities/r2Client.ts)):**
   - Lazy singleton `S3Client` configured with `region: 'auto'`, `forcePathStyle: true`, and presigned URL helpers (`signHlsPutUrl`, `signMultipartParts`, `signDownloadUrl` with RFC 5987 UTF-8 `Content-Disposition` via `downloadFilename.ts`).
   - Deterministic HLS folder keys (`hls/video-<id>`), path-traversal validation (`validateHlsFolderKey`), and optimal `Cache-Control` headers (`immutable` for `.mp4`/`.bin`, `max-age=3600` for `.m3u8`).
   - *Coupling:* `getR2Config()` falls back to `'https://media.almuqawim.net'` (line 32) and `extractR2KeyFromUrl()` falls back to `'my-payload-media'` (line 376).

2. **Resilient Browser Direct Upload Engine ([`src/utilities/r2DirectUpload.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/utilities/r2DirectUpload.ts)):**
   - **1,324 lines**, zero domain/brand coupling, covered by **5 comprehensive Vitest unit tests** in `tests/int/r2DirectUpload.int.spec.ts`.
   - Routes files `<= 10 MB` (non-AV) through XHR `POST /api/media` with progress telemetry (`uploadViaStandardApiWithProgress`) and files `> 10 MB` or video/audio through Direct-to-R2 S3 Multipart (`10 MB` chunks, 4 concurrent parts, batch presigning of 40 parts).
   - Implements `SpeedTracker` (5s rolling speed window), `localStorage` resumable sessions (48h TTL + R2 `listParts` reconciliation), and a multi-tier XHR watchdog (`stallTimeoutMs` 18s, `responseWaitTimeoutMs` 35s, `slowCollapse` straggler killer when peak `>= 1 MB/s`, and adaptive `partHardTimeoutMs`).
   - Registers completed R2 uploads into Payload using `context: { skipCloudStorage: true }` and **omits `url`** from `payload.create({ data })` so Payload does not attempt to fetch the 10 GB file back into Worker memory.

3. **Single-File Byte-Range HLS Uploader (`src/utilities/hlsParser.ts` + `src/utilities/hlsUpload/index.ts` + `src/utilities/videoHlsMatcher.ts`):**
   - Extracts dropped folders recursively via `webkitGetAsEntry` / `webkitRelativePath`, parses `master.m3u8` (`#EXT-X-STREAM-INF`) and variant `.m3u8` (`#EXT-X-MAP`, `#EXT-X-BYTERANGE`, `#EXTINF`), validates `.remux.bin` / `.remux.json` sidecars, runs `/api/videos/hls-preflight` to skip identically sized MP4s already on R2, uploads `master.m3u8` last, verifies public reachability, and commits via `/api/videos/replace-hls`.
   - `videoHlsMatcher.ts` (267 lines, commit `15a8f42`) generates collision-resistant ASCII R2 folder keys (`formatDeterministicHlsFolderKeyFromName` → `hls/pkg-<16-hex>-<slug>`) for Arabic folder names and enables `VideoBulkUpload` to auto-skip videos that already have uploaded HLS packages.

4. **Media URL Transformation ([`src/utilities/getMediaUrl.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/utilities/getMediaUrl.ts)):**
   - Rewrites `/api/media/file/*`, `/media/*`, and `*.r2.dev/*` to `R2_PUBLIC_URL`.
   - Optionally wraps raster images in Cloudflare Image Transformations (`/cdn-cgi/image/...`) when `NEXT_PUBLIC_ENABLE_CF_TRANSFORMS === 'true'`.
   - *Coupling:* Hardcodes `R2_PUBLIC_HOST = 'media.almuqawim.net'` and `TRANSFORM_ZONE = 'https://almuqawim.net'`.

5. **MP4 Remux Companion Worker ([`workers/mp4-remux/src/index.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/workers/mp4-remux/src/index.ts)):**
   - Independent Cloudflare Worker with R2 binding `VIDEO_BUCKET`.
   - Reads small `.remux.bin` sidecar headers (containing progressive `moov` header bytes + `skipRanges`), supports HTTP `Range` (`206 Partial Content`) and `HEAD`, and streams stitched progressive MP4 downloads via `FixedLengthStream` and a backpressure-aware `createChunkedR2Stream` (64 MB segments with 8 retries).
   - *Coupling:* Fallback `R2_PUBLIC_URL` `'https://media.almuqawim.net'`; `wrangler.jsonc` references specific bucket `my-payload-media`.

---

## 8. API Endpoints, Search & Frontend Architecture Audit

### 8.1 Next.js Route Handlers (`src/app/(frontend)/`)
- **`GET /api/search` (`src/app/(frontend)/api/search/route.ts`, 466 lines):** Multi-type search across all **8 collections** (`posts`, `books`, `videos`, `video-series`, `audio`, `galleries`, `tweets`, `pages`). Executes sequential/bounded queries tuned for D1, scores results in memory via `computeRelevanceAndMatches()`, deduplicates (`dedupeSearchResults`), excludes drafts, `pages` `home`, and legacy audio duplicate posts (`LEGACY_AUDIO_POST_CATEGORY_ID = '21'`), enriches missing media/book covers, and filters ignored categories (`1..8`).
- **`GET /api/posts-block` & `GET /api/books-block`:** Paginated JSON APIs supporting client-side "Load More" and interactive filtering inside `PostsBlock` and `BooksBlock`.
- **`/next/preview` & `/next/exit-preview`:** Draft mode preview token validation (`PREVIEW_SECRET`, enforcing relative path checks via `isSafeRelativePreviewPath`), Payload auth check, and redirection (`generatePreviewPath.ts` maps `posts`, `pages`, `audio`, `videos`, `video-series`, `galleries`, `books`).
- **Dynamic Sitemaps:** `pages-sitemap.xml`, `posts-sitemap.xml`, `books-sitemap.xml`, `videos-sitemap.xml` under `src/app/(frontend)/(sitemaps)/`.

### 8.2 Frontend Routes & Persistent Providers
- **Routes:** Home (`/`), dynamic Pages (`/[slug]`), Posts archive & paginated & date-path detail (`/posts/[...slug]`), Categories archive & hierarchical layouts (`/categories/[...slug]` supporting `default`, `magazine`, `hub` + redirect handling for audio/gallery/tweets categories), Books directory & reader (`/books`, `/books/[slug]`), Videos archive/series/detail (`/videos`, `/videos/series/[slug]`, `/videos/[slug]`), Audio archive/detail (`/audio`, `/audio/[slug]`), Galleries archive/detail (`/galleries`, `/galleries/[slug]`), Tweets archive (`/tweets`), Search (`/search`).
- **Root Layout ([`src/app/(frontend)/layout.tsx`](file:///C:/Users/Admin/Desktop/DEV/payload-core/src/app/%28frontend%29/layout.tsx)):** Forces `export const dynamic = 'force-dynamic'`, `dir="rtl"`, `lang="ar"`, loads Google Fonts `Cairo` + `Amiri` + `Geist`, sets Al-Muqawim metadata and `#6a0000` viewport theme color, and wraps `<Header />`, `{children}`, `<Footer />` in `<Providers>`.
- **Providers (`src/providers/`):** `ThemeProvider` (light/dark via `data-theme`), `HeaderThemeProvider`, `SearchProvider` (`SearchOverlay`), and `AudioProvider` (persistent bottom `NowPlayingBar` with RTL range seek slider and `ResizeObserver` body padding adjustment).

### 8.3 Page Builder Blocks (`src/blocks/` — 23 Layout Blocks + Inline/Shared)
Registered in `Pages` (`src/collections/Pages/index.ts`) and rendered via `src/blocks/RenderBlocks.tsx`:
- **Standard / Generic Layout Blocks (5 layout + 2 Lexical inline):** `ArchiveBlock`, `CallToAction`, `Content`, `FormBlock`, `MediaBlock` (plus Lexical inline `Banner`, `Code`, and post footer `RelatedPosts`).
- **Multi-Style Configurable Portal Blocks (8):** `HeroSlider`, `PostSlider`, `PostsBlock`, `FeaturedGrid`, `StatsBlock`, `TickerBlock`, `VideoSection`, `GalleryBlock`.
- **Domain / Media-Collection Specific Blocks (10):** `BooksBlock` (6 styles incl. 3D wooden shelf), `VideosBlock`, `TweetsBlock` (stream/slider + compact 2-tweet stepper), `PositionsAndTweetsBlock` (combines `مواقف وبيانات` + Tweets), `LessonsBlock` (`سلسلة الدروس`), `OpinionBlock`, `InfographicsBlock`, `ShuhadaaBlock` (`شهداء على طريق القدس`), `TriColumnBlock` (hardcoded 3 columns: Publishing / Positions / Lessons), `PersianSoundCloudBlock` (hardcoded Persian category + SoundCloud embed).
- *Video UI Suite (`src/videos/`):* Upgraded watch/library experience including `VideoPlayer.tsx`, `VideoFilterBar.tsx`, `SeriesPlaylistPanel.tsx`, `SeriesCard.tsx`, `UpNextVideoList.tsx`, and `localStorage`-backed `watchHistory.ts`.
- *Note:* `RenderBlocks.tsx` also contains hardcoded pairing logic combining adjacent `lessonsBlock` + `videosBlock` into a 2-column grid (lines 76–92).

### 8.4 Styling & Design System (`src/app/(frontend)/globals.css` & `tailwind.config.mjs`)
- Tailwind CSS v4 CSS-first `@theme` configuration (`globals.css`), `@plugin "@tailwindcss/typography"`, `@custom-variant dark (&:is([data-theme='dark'] *))`.
- Brand identity baked into CSS: `--primary: #6a0000`, `--header-navbar-bg: #6a0000`, dark-mode `#f87171` / `#420000`, `direction: rtl; text-align: right;` on `body`, Vidstack RTL menu CSS overrides (`!important` rules on `.vds-menu-items`), and footnote pulse animations.

### 8.5 Arabic NLP & Domain Utilities
- **`src/utilities/sanitizeText.ts` (514 lines):** HTML entity decoding, `normalizeArabic()`, stop-word set (`ARABIC_STOP_WORDS`), `getArabicSearchVariants()`, affix-tolerant word-boundary regexes (`buildArabicWordBoundaryRegex`, `buildArabicPhraseRegex`, `buildArabicHighlightRegex`).
- **`src/search/searchUtils.ts` (675 lines):** Multi-word D1-safe `Where` builder (`slice(0, 4)` tokens to stay below D1 bound parameter limits), minimum token span proximity scoring (`computeRelevanceAndMatches`), snippet extraction (`getContentSnippet`), `dedupeSearchResults()`, `matchesSearchTypeFilter()`, `isExcludedSearchPost()` (hardcodes `LEGACY_AUDIO_POST_CATEGORY_ID = '21'`, `LEGACY_GALLERY_POST_CATEGORY_ID = '22'`), and `isIgnoredCategory()` (hardcodes IDs `1..8`).
- **`src/utilities/enhanceArabicTypography.ts` (659 lines):** Parses Lexical JSON from legacy WordPress posts/sermons, detects `الخطبة الأولى` / `الخطبة الثانية`, splits fused paragraphs, detects Quranic verses (`{...}`, `﴿...﴾`, Uthmani script in parentheses) for `Amiri` font styling, unwraps `hodaalquran.com` links, and wires bidirectional Word footnotes (`#_ftnN` / `#_ftnrefN`).

---

## 9. Build, Deployment, Testing & Repository Hygiene Audit

### 9.1 Next.js & Cloudflare Build Pipeline ([`next.config.ts`](file:///C:/Users/Admin/Desktop/DEV/payload-core/next.config.ts), `scripts/`)
- **Conditional Worker Aliasing:** When `WORKERS_CI === '1'` or `OPEN_NEXT_BUILD === '1'`, `next.config.ts` sets `images.unoptimized = true` and aliases `sharp`, `drizzle-kit`, `drizzle-kit/api`, `@libsql/client` (`@libsql/client/web`), and `libsql` to shims in `src/cloudflare-shims/`.
- **Build & Deploy Scripts (`package.json`):**
  - `build:next`: runs `next build --webpack` + `scripts/include-libsql-in-next-trace.mjs`.
  - `preview` / `deploy` / `upload`: runs `opennextjs-cloudflare build`, `scripts/strip-local-media-from-cf-assets.mjs` (deletes `public/media` and any asset `>= 25MB`), and `scripts/patch-cf-windows-handler.mjs` before Wrangler preview/deploy.
  - **Broken Path Coupling in `scripts/patch-cf-windows-handler.mjs` (Line 8):** Hardcodes regex `/import\("(D:\/DEV\/payload-core[^"]+)"\)/g`! Running `pnpm deploy` or `pnpm preview` from any other drive or folder name (e.g., `C:\Users\Admin\Desktop\DEV\payload-reusablekit`) fails to rewrite absolute Windows imports in `.open-next/server-functions/default/handler.mjs`.
- **Stale Infrastructure Artifacts:**
  - `.env.example` still lists `DATABASE_URL=mongodb://127.0.0.1/your-database-name` from the upstream Payload template.
  - `Dockerfile` and `docker-compose.yml` still reference `mongo:latest` and `yarn`, completely disconnected from the Cloudflare D1 + OpenNext architecture.
  - `wrangler.jsonc` hardcodes `database_id`, `service: "payload-core"`, `REMUX_WORKER_URL`, `R2_PUBLIC_URL`, and `PAYLOAD_SECRET` fallback.

### 9.2 Repository Hygiene & One-Off Scripts Bloat
- **Root-level transient/debug files + working-tree `knip` setup:** `content_bundles_discovery.html` (1.68 MB), `galleries_migration_selector.html` (227 KB), `linked_media_ui_proposals.html` (78 KB), `review_dashboard.html` (824 KB), `videos_taxonomy_minimal.html` (197 KB), `sermons_batch_20.json` (2.52 MB), `batch_evaluation.json` (44 KB), `categories_and_menu.json`, `local.db`, `payload-core.db`, `backups/`, `tmp/`, plus uncommitted `knip.json` (and 17 deleted unused source files in the Nov 28 working tree).
- **`scripts/` directory (147 files):** Only **6 scripts** are active build/infra tooling (`cloudflare-or-next-build.mjs`, `include-libsql-in-next-trace.mjs`, `patch-cf-windows-handler.mjs`, `strip-local-media-from-cf-assets.mjs`, `configure-r2-cors.ts`, `cf-wrangler-deploy.mjs`). Over **140 files** are one-off WordPress XML imports, Turso-to-D1 sync scripts, Al-Wefaq cleanup scripts, 2022–2025 video metadata scrapers & D1 sync scripts, remote search index sync (`sync-remote-search-index.py`), HTML curation generators, and SQL hotfix dumps.

### 9.3 Testing Infrastructure (`tests/`)
- **Integration Tests (`tests/int/` — 4 Vitest Suites):**
  - `api.int.spec.ts`: Minimal 20-line Payload Local API smoke test (`payload.find({ collection: 'users' })`).
  - `r2DirectUpload.int.spec.ts`: 487-line Vitest suite using `MockXMLHttpRequest` and fake timers covering `SpeedTracker`, stall recovery, slow-collapse straggler detection, batch presigning + 403 re-signing, and `AbortController` cancellation.
  - `searchUtils.int.spec.ts`: 189-line suite covering multi-collection search filters, D1 `LIKE` parameter cap assertions, `dedupeSearchResults`, proximity relevance scoring, and `isExcludedSearchPost`.
  - `videoHlsMatcher.int.spec.ts`: 84-line suite covering deterministic Arabic→ASCII `hls/pkg-<hash>` R2 folder keys, `hasHlsStream` skipping, and title/episode matching.
- **E2E Tests (`tests/e2e/`):** `admin.e2e.spec.ts` and `frontend.e2e.spec.ts` via Playwright.

---

## 10. Risk Register, Coupling Hotspots & Technical Debt

| Severity | Finding | Exact Location | Impact on Reusability |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | Hardcoded fallback JWT, maintenance & preview secrets (`'almuqawim-secret-fallback-preview-2026'`, `'almuqawim-preview-secret-2026'`) | `src/payload.config.ts#L622,663,701,741`, `wrangler.jsonc#L58-L59` | Severe security risk if inherited by new projects; unauthenticated triggers on D1 maintenance routes & predictable preview tokens. |
| **HIGH** | Raw SQL schema bootstrapping & project-specific data mutations in `onInit` | `src/payload.config.ts#L764-L928`, `init*Database.ts`, `initSearchSchema.ts`, `applyVideoCovers.ts`, `cleanupForeignWefaqPosts.ts` | Fails or mutates data unexpectedly on fresh databases; bypasses Drizzle migrations. |
| **HIGH** | Hardcoded Windows absolute path regex in OpenNext build patcher | `scripts/patch-cf-windows-handler.mjs#L8` | Breaks Cloudflare builds on any drive/path other than `D:/DEV/payload-core`. |
| **HIGH** | Hardcoded domain (`almuqawim.net`) and R2 CDN (`media.almuqawim.net` / `pub-9d162...r2.dev`) across utilities and UI | `src/plugins/index.ts`, `src/utilities/getMediaUrl.ts`, `src/utilities/r2Client.ts`, `VideoSourceField.tsx`, `SeoLivePreview/index.tsx`, `workers/mp4-remux/src/index.ts` | New projects load media from or generate canonical links to Al-Muqawim's production domain. |
| **MEDIUM** | Hardcoded Al-Muqawim category IDs & DB record IDs | `CategoriesCell` (`8..30`, `lib-1..4`), `searchUtils.ts` (`1..8`, `'21'`, `'22'`), `isGalleryCategory.ts` (`id === 22`), `TocEditor` (`1696,1691,1647`), `Tweets/hooks/beforeChange.ts` (`[32]`) | Displays wrong category badges, excludes valid posts/categories, or misbehaves on new databases with different auto-increment IDs. |
| **MEDIUM** | Admin UI (`BeforeDashboard`, `AdminMobileNav`, `custom.scss`) & `/api/dashboard-stats` hardcode all 11 content collections | `BeforeDashboard/index.tsx`, `AdminMobileNav/index.tsx`, `src/payload.config.ts#L318-L549` | Removing or renaming domain collections (`tweets`, `videos`, `books`) causes 404/500 errors in dashboard stats and broken nav links. |
| **MEDIUM** | Role access helpers default missing `user.role` to `'admin'` | `src/access/isAdmin.ts`, `isAdminOrEditor.ts`, `isAdminOrSelf.ts`, `foldersAndBulk.ts` | Privilege escalation risk if a user record is created without a `role`. |
| **LOW** | Residual Turso/libSQL & MongoDB/Docker artifacts | `package.json`, `next.config.ts`, `Dockerfile`, `docker-compose.yml`, `.env.example`, `scripts/include-libsql-in-next-trace.mjs` | Unnecessary bundle bloat, confusing onboarding, and broken Docker/env templates. |
