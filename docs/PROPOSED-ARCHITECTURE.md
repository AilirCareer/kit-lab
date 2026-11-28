# Proposed Architecture: `payload-reusablekit`

**Target Repository:** `C:\Users\Admin\Desktop\DEV\payload-reusablekit`  
**Derived From:** `C:\Users\Admin\Desktop\DEV\payload-core`  

This document defines a **clean, pragmatic, modular architecture** for `payload-reusablekit`. Its primary objective is to preserve every high-value engineering asset built in `payload-core` (Cloudflare D1 + OpenNext runtime, Direct-to-R2 multipart + HLS pipeline, Arabic/RTL admin workspace, search engine, RBAC, and optional media/bundling modules) while making it effortless to spin up brand-new websites with completely different schemas, languages (`ar`/`rtl` or `en`/`ltr`), visual identities, and frontends.

---

## 1. Architectural Philosophy & Anti-Overengineering Guardrails

> [!IMPORTANT]
> **Why a Single-Repo Modular Starter (Template) Instead of a 15-Package Monorepo?**
> Moving `payload-core` directly into a multi-package npm/Turborepo monorepo with published `@kit/*` packages would introduce heavy build/versioning overhead, Payload `importMap` path-resolution fragility across package boundaries, and Tailwind CSS v4 / SCSS compilation friction across symlinked packages.  
> Instead, `payload-reusablekit` uses a **Single-Repo Layered Modular Architecture** where separation is enforced by clean directory boundaries (`core/`, `modules/`, `config/`, `frontend/`) and one central configuration contract (`src/config/site.config.ts`).

### Core Design Principles
1. **Zero Hardcoded Identity:** Never scatter site names, domains (`almuqawim.net`), R2 URLs, fallback secrets, category IDs, or brand hex colors across collections, components, or utilities. Everything reads from `src/config/site.config.ts` or validated `process.env`.
2. **Composable Feature Modules:** Every project starts with a lean **Core CMS** (`Users`, `Media`, `Pages`, `Posts`, `Categories`, `Header`, `Footer`). Complex media subsystems (`videos`, `audio`, `galleries`, `books`, `content-bundles`, `micro-posts`) live in `src/modules/` and can be enabled, customized, or deleted cleanly without breaking the Admin Dashboard, Search, or Command Palette.
3. **Headless-Ready Separation Inside Next.js:** Payload collections, hooks, access rules, search indexing, and data query helpers are strictly decoupled from Next.js visual components (`src/blocks/*`, `src/app/(frontend)/*`). Replacing the entire frontend design system never touches Payload CMS internals.
4. **Official Drizzle Migrations Over `onInit` SQL Hacks:** A fresh project created from `payload-reusablekit` initializes cleanly via standard Payload Drizzle migrations—zero `CREATE TABLE IF NOT EXISTS` or hardcoded data patches inside `onInit`.

---

## 2. Target Repository Structure

```text
payload-reusablekit/
├── .agents/                          # Open Agent Skills & permanent rules (Cursor + Antigravity)
│   ├── rules/                        # Always-on architectural & security rules
│   └── skills/                       # 9 lifecycle skills + existing Payload/UI skills
├── AGENTS.md                         # Universal AI agent entry point
├── docs/                             # Architecture, audit, extraction & skills docs
├── public/
│   ├── branding/                     # Replaceable project logos, favicons, OG image, PWA icons
│   ├── admin.webmanifest             # Generated or configured per siteConfig
│   ├── manifest.webmanifest
│   ├── offline.html
│   └── sw.js
├── scripts/                          # ONLY reusable infra & ops scripts (5-6 scripts max)
│   ├── cf-wrangler-deploy.mjs
│   ├── cloudflare-or-next-build.mjs
│   ├── configure-r2-cors.ts
│   ├── patch-cf-windows-handler.mjs  # Fixed to use process.cwd() dynamically
│   └── strip-local-media-from-cf-assets.mjs
├── workers/
│   └── mp4-remux/                    # Optional companion Worker for progressive HLS MP4 downloads
├── src/
│   ├── config/                       # <--- SINGLE SOURCE OF TRUTH
│   │   ├── site.config.ts            # Site identity, locale/RTL, enabled modules, theme, SEO
│   │   └── modules.registry.ts       # Resolves collections, blocks, search targets & dashboard cards
│   ├── core/                         # <--- CORE REUSABLE INFRASTRUCTURE (Domain-agnostic)
│   │   ├── access/                   # anyone, authenticated, authenticatedOrPublished, RBAC
│   │   ├── admin/                    # Reusable Admin components (BeforeDashboard, AdminMobileNav,
│   │   │                             # AdminPwa, MediaLibrary, TableCells, CategoryTreeField,
│   │   │                             # CollectionStatsFilter, SeoLivePreview, Branding)
│   │   ├── endpoints/                # Dynamic /dashboard-stats & health endpoints
│   │   ├── fields/                   # defaultLexical, link, linkGroup, createSlugField, createSeoTab
│   │   ├── hooks/                    # populatePublishedAt, populateAuthors, sanitizeMetaDescription,
│   │   │                             # createRevalidateHooks, postSlugStrategy
│   │   ├── i18n/                     # Arabic (`ar.ts`) & English (`en.ts`) admin dictionaries, hijriDate
│   │   ├── plugins/                  # Factory configuring redirects, nestedDocs, seo, formBuilder, search, s3
│   │   ├── runtime/                  # isCloudflareWorkers, loadSharp.node, cloudflare-shims/
│   │   ├── search/                   # Search field overrides, beforeSync (+ extractTextFromPageBlocks),
│   │   │                             # dedupe/type helpers & optional Arabic pack
│   │   ├── seo/                      # generateMeta, mergeOpenGraph, dynamic generatePreviewPath
│   │   ├── storage/                  # r2Client, r2DirectUpload, getMediaUrl, downloadFilename
│   │   └── utilities/                # getURL, getDocument, getGlobals, getRedirects, clampPagination, etc.
│   ├── collections/                  # <--- BASE STARTER COLLECTIONS (Customizable per project)
│   │   ├── Users/
│   │   ├── Media/                    # Includes multipart.ts & foldersAndBulk.ts handlers
│   │   ├── Pages/
│   │   ├── Posts/
│   │   └── Categories/
│   ├── globals/                      # <--- BASE NAVIGATION GLOBALS
│   │   ├── Header/
│   │   └── Footer/
│   ├── modules/                      # <--- OPTIONAL, SELF-CONTAINED FEATURE MODULES
│   │   ├── videos/                   # Videos + VideoSeries, HLS upload/parser, deterministic hls/pkg-* keys,
│   │   │                             # VideoSourceField, VideoBulkUpload, player, watchHistory, UpNextVideoList
│   │   ├── audio/                    # Audio collection + AudioProvider persistent player
│   │   ├── galleries/                # Galleries collection + photo lightbox helpers
│   │   ├── books/                    # Books + LibraryCategories + BookSortBoard + reorder endpoint
│   │   ├── content-bundles/          # ContentBundles collection + contentLinks endpoints + LinkedContentPanel
│   │   ├── micro-posts/              # Optional short-form feed (generalized from Tweets)
│   │   └── arabic-editorial/         # Optional Hijri dates, Basmala SEO rule, enhanceArabicTypography, TocEditor
│   ├── blocks/                       # <--- DECOUPLED PAGE BUILDER BLOCKS
│   │   ├── core/                     # ArchiveBlock, Banner, CallToAction, Code, Content, FormBlock, MediaBlock
│   │   ├── portal/                   # Optional rich editorial blocks (HeroSlider, PostSlider, PostsBlock, FeaturedGrid, StatsBlock, TickerBlock)
│   │   └── RenderBlocks.tsx          # Resolves active core + module + project blocks
│   ├── heros/                        # LowImpact, MediumImpact, HighImpact, PostHero
│   ├── components/                   # Pure frontend UI primitives (ui/*, RichText, Media, Link, Pagination, AdminBar, SearchOverlay)
│   ├── providers/                    # ThemeProvider, HeaderThemeProvider, SearchProvider, conditional AudioProvider
│   ├── migrations/                   # Clean Drizzle migrations initialized per project
│   ├── app/
│   │   ├── (payload)/                # Payload admin routes & parameterized custom.scss
│   │   └── (frontend)/               # Independent Next.js frontend routes + theme.css / globals.css
│   └── payload.config.ts             # Clean ~120-line root assembly file
├── tests/
│   ├── int/                          # r2DirectUpload, searchUtils, videoHlsMatcher & core API integration tests
│   └── e2e/                          # Admin & frontend smoke tests
├── .env.example                      # Accurate Cloudflare D1 + R2 + Secrets template
├── knip.json                         # Dead-code & unused dependency guard
├── next.config.ts                    # Portable Cloudflare shims + env-driven remotePatterns
├── open-next.config.ts
├── wrangler.jsonc                    # Parameterized starter template
└── package.json
```

---

## 3. Architectural Blueprint Across Key Dimensions

### 3.1 Centralized Configuration Contract (`src/config/site.config.ts`)

Instead of editing 15+ files to rename a site, change domain names, switch from Arabic RTL to English LTR, or toggle features, every new project edits **one typed configuration file**:

```ts
export interface SiteConfig {
  identity: {
    name: string                // e.g. "Acme Research Center"
    shortName: string           // e.g. "Acme"
    tagline: string
    domain: string              // e.g. "acme.org" (without protocol)
    defaultDescription: string
    supportEmail?: string
  }
  locale: {
    defaultLanguage: 'ar' | 'en'
    supportedLanguages: Array<'ar' | 'en'>
    direction: 'rtl' | 'ltr'
    timezone: string            // e.g. "UTC", "Asia/Bahrain"
    enableHijriDates: boolean
  }
  branding: {
    primaryColor: string        // Single hex driving admin & frontend CSS defaults
    logoLightUrl: string
    logoDarkUrl: string
    iconUrl: string
    ogImageUrl: string
  }
  features: {
    // Toggle optional modules cleanly on/off
    modules: {
      videos: boolean
      audio: boolean
      galleries: boolean
      books: boolean
      contentBundles: boolean
      microPosts: boolean
      arabicEditorial: boolean
    }
    adminPwa: boolean
    postSlugStrategy: 'title-slug' | 'date-id'
    enableCloudflareImageTransforms: boolean
  }
  search: {
    enableArabicMorphology: boolean
    ignoredCategoryIds: string[] // Empty [] in new projects; replaces hardcoded 1..8
  }
}
```

**How `site.config.ts` Eliminates Legacy Coupling:**
- `plugins/index.ts` reads `siteConfig.identity.name` for `generateTitle` instead of `'الموقع الرسمي لسماحة آية الله الشيخ عيسى أحمد قاسم'`.
- `SeoLivePreview` reads `siteConfig.identity.name` and `siteConfig.identity.domain` instead of `'almuqawim.net'`, and runs the Basmala check only when `siteConfig.features.modules.arabicEditorial === true`.
- `BeforeLogin`, `AfterLogin`, `Logo`, `Icon`, `AdminPwa`, and `app/(frontend)/layout.tsx` pull brand title, domain, logo paths, `<html dir>` / `<html lang>`, and metadata dynamically.

---

### 3.2 Module Registry & Independent Content Schemas (`src/config/modules.registry.ts`)

```mermaid
flowchart LR
    Config["site.config.ts\n(Enabled Modules)"] --> Registry["modules.registry.ts"]
    Registry --> PayloadCfg["payload.config.ts\n(Active Collections & Search Targets)"]
    Registry --> PagesBlocks["Pages Collection\n(Active Layout Blocks)"]
    Registry --> DashboardAPI["/api/dashboard-stats\n(Dynamic Collection Counts)"]
    Registry --> AdminUI["BeforeDashboard & AdminMobileNav\n(Dynamic Quick Actions & Nav)"]
```

Each optional module in `src/modules/<module-name>/index.ts` exports a lightweight, uniform descriptor (avoiding heavy plugin magic):

```ts
export interface StarterModule {
  key: string
  collections: CollectionConfig[]
  endpoints?: Endpoint[]
  blocks?: Block[]
  previewRoutes?: Record<string, string> // Maps slug -> route prefix for dynamic generatePreviewPath
  searchCollections?: string[]
  dashboardCards?: DashboardCardMeta[]
  quickCreateActions?: QuickCreateMeta[]
  linkable?: boolean // Registered into ContentBundles if contentBundles module is active
}
```

**Benefits:**
- Adding a brand-new custom collection (e.g., `Products`, `Courses`, `Events`) for a client site automatically registers it in Payload, optionally exposes it in `/api/dashboard-stats`, `BeforeDashboard`, and `AdminMobileNav` without touching core admin components.
- Disabling `videos`, `tweets`, or `books` completely removes their database tables, admin routes, sidebar items, and dashboard queries—no 404/500 errors from `BeforeDashboard` or `dashboard-stats`.

---

### 3.3 Dynamic, Reusable Admin Customizations

1. **Dynamic `GET /api/dashboard-stats` & `BeforeDashboard`:**
   - Instead of 28 hardcoded `payload.count` calls, `/api/dashboard-stats` loops over the active dashboard collections registered in `modules.registry.ts` (checking `versions?.drafts` dynamically to decide whether to query `published`/`draft` counts).
   - `BeforeDashboard` renders KPI cards, quick-create actions, recent item tabs, and directory cards from the returned metadata and `siteConfig`, rather than hardcoding 11 collections.
2. **Dynamic `AdminMobileNav` & Command Palette (`Ctrl+K`):**
   - Derives `QUICK_ITEMS` from active collections + globals.
   - Command Palette live search queries `/api/content-links/search` when `contentBundles` is enabled, or falls back to Payload's built-in `/api/search` / REST query across active collections.
   - Respects `siteConfig.locale.direction` (`rtl` vs `ltr`) rather than forcing `dir="rtl"` and `payload-lng=ar` cookie globally.
3. **Clean `CategoriesCell`:**
   - Removes the Al-Muqawim `PRESEEDED_CATEGORIES` map (`'8'..'30'`, `'lib-1'..'lib-4'`), keeping the module-level runtime `fetch('/api/categories?limit=100')` cache and generic fallback (`#id`).
4. **Unified `CollectionStatsFilter`:**
   - Consolidates `PostStatsFilter`, `VideoStatsFilter`, `TweetStatsFilter`, and `ContentStatsFilter` into one parameterized component accepting `{ collectionSlug, cards: StatFilterCard[] }`.
5. **Dual-Direction & Brandable `custom.scss`:**
   - Extracts `#841919` / `#6a0000` into CSS variables (`--theme-brand-500`, `--theme-brand-600`, `--theme-brand-700`) injected at the admin root from `siteConfig.branding.primaryColor`.
   - Scopes RTL layout rules (`direction: rtl`, chevron flips `scaleX(-1)`, sidebar right-border flip) under `[dir='rtl']` selectors rather than unconditionally applying them to `.template-default`, enabling both English LTR and Arabic RTL admin panels out of the box.

---

### 3.4 Independent Frontend Architecture & Flexible Theming

```text
Payload CMS Data Layer               Frontend Presentation Layer
──────────────────────               ───────────────────────────
src/core/queries/*       ──DTOs──▶   src/app/(frontend)/<routes>/page.tsx
src/core/seo/generateMeta            src/app/(frontend)/globals.css (Theme Tokens)
src/core/storage/getMediaUrl         src/blocks/<site-blocks>/
                                     src/components/RichText & Media
```

1. **Decoupled Styling & Theme Tokens:**
   - `src/app/(frontend)/globals.css` defines semantic Tailwind v4 tokens (`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--card`, `--accent`, `--radius`, `--font-sans`, `--font-display`) with neutral starter defaults (e.g., Slate/Blue or Neutral Charcoal instead of `#6a0000` crimson).
   - `globals.css` removes site-specific `.vds-menu-items` crimson overrides and moves them to the optional `videos` module stylesheet.
2. **Independent Frontend Templates:**
   - The starter ships only minimal, unopinionated frontend routes (`/`, `/[slug]`, `/posts`, `/posts/[...slug]`, `/categories/[...slug]`, `/search`) and the 7 core Payload blocks (`Content`, `MediaBlock`, `CallToAction`, `ArchiveBlock`, `FormBlock`, `Banner`, `Code`) + clean `Header`/`Footer` shells.
   - Rich multi-style blocks from `payload-core` (`HeroSlider`, `PostSlider`, `PostsBlock`, `FeaturedGrid`, `StatsBlock`, `TickerBlock`) are placed in `src/blocks/portal/` as opt-in reference blocks that a new frontend can adopt, restyle, or replace entirely.

---

### 3.5 Database, Storage & Edge Runtime Architecture

1. **Database & Migrations:**
   - Uses `@payloadcms/db-d1-sqlite` with `cloudflare.env.D1`.
   - Removes `onInit` raw SQL table creators and data repair scripts. New projects generate initial Drizzle migrations (`pnpm payload migrate:create`) matching their exact enabled modules, then run `wrangler d1 migrations apply` / `payload migrate`.
   - Removes residual `@libsql/client`, `@libsql/core`, `@libsql/hrana-client`, `include-libsql-in-next-trace.mjs`, and Mongo `Dockerfile`/`docker-compose.yml` unless explicitly kept as an optional local Node/Turso profile.
2. **Storage & Media URL Resolution:**
   - **Strict Local Dev Fallback:** In `getMediaUrl.ts`, if `NEXT_PUBLIC_R2_PUBLIC_URL` / `R2_PUBLIC_URL` is unset, return local `/api/media/file/${filename}` paths rather than falling back to `https://media.almuqawim.net`.
   - **Direct-to-R2 Multipart (`r2Client.ts` + `r2DirectUpload.ts`):** When `R2_BUCKET` / `R2_ENDPOINT` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` are configured, large uploads bypass the 25 MB Cloudflare Worker limit via presigned multipart PUTs directly to R2. When R2 is unconfigured in local dev, `r2DirectUpload.ts` already falls back gracefully to `uploadViaStandardApiWithProgress` (`/api/media`).
   - **Cloudflare Image Transformations:** Opt-in via `NEXT_PUBLIC_ENABLE_CF_TRANSFORMS=true` and `NEXT_PUBLIC_CF_TRANSFORM_ZONE` (replacing hardcoded `https://almuqawim.net`).
3. **Environment & Secret Hygiene:**
   - No hardcoded fallback `PAYLOAD_SECRET`, `CRON_SECRET`, or `PREVIEW_SECRET` anywhere in `payload.config.ts` or `wrangler.jsonc`.
   - Startup validation helper (`src/config/env.ts`) fails fast in production if `PAYLOAD_SECRET` is missing or equal to a placeholder string.
4. **Portable OpenNext Build Pipeline:**
   - `scripts/patch-cf-windows-handler.mjs` replaces `/import\("(D:\/DEV\/payload-core[^"]+)"\)/g` with dynamic path matching derived from `path.resolve('.').replaceAll('\\', '/')`, making Windows OpenNext builds work from any directory.
