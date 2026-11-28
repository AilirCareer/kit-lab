---
name: payload-nextjs-integration
description: Use when wiring Next.js App Router pages, Server Actions, Route Handlers, draft Live Preview, on-demand ISR revalidation, dynamic sitemaps, or search endpoints to Payload CMS.
---

# Integrate Next.js App Router with Payload CMS

## Workflow
1. **Server Queries:** Call `getPayload({ config: configPromise })`, resolve draft state via `resolveDraftAccess()` (`src/core/utilities/resolveDraftAccess.ts`), and pass `overrideAccess: draft` only when draft preview is authenticated.
2. **Draft & Live Preview:** Wire collection `admin.livePreview.url` and `admin.preview` to `generatePreviewPath` (`@/core/seo/generatePreviewPath`), render `<LivePreviewListener />` + `<AdminBar />`, and validate preview tokens with `getPreviewSecret()`.
3. **On-Demand Revalidation:** Attach `createRevalidateHooks()` (`@/core/hooks/createRevalidateHooks`) and update XML routes under `src/app/(frontend)/(sitemaps)/`.
4. **API Routes & Search:** Clamp pagination via `clampPagination` (`@/core/utilities/clampPagination`) and use D1-safe helpers from `@/core/search/searchUtils`.
