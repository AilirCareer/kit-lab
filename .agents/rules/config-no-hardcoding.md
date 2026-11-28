# Configuration & Zero-Hardcoding Rules

Apply these rules across the entire codebase (`src/**`, `scripts/**`, `public/**`, `workers/**`):

1. **Zero Hardcoded Site Identity or Domains:** Never hardcode client/project names, domains, handles, or R2 bucket hostnames in collections, admin components, frontend layouts, or utilities. Read identity, locale (`ar`/`en`, `rtl`/`ltr`), branding, and feature flags from `src/config/site.config.ts`, and read storage/worker URLs from `process.env` via `@/config/env`.
2. **Zero Hardcoded Database IDs:** Never branch logic on specific auto-increment DB row IDs (e.g. hardcoded category IDs, user IDs, or post IDs) in hooks, search filters, table cells, or components. Use `slug` lookups or `siteConfig` instead.
3. **Module Independence:** Any feature inside `src/modules/` MUST tolerate being toggled off in `site.config.ts` without causing broken dashboard queries, navigation items, or Payload schema relationship errors.
4. **R2 Offline Dev Fallback:** Use `getMediaUrl()` (`@/core/storage/getMediaUrl`) so local development works cleanly with `/api/media/file/*` when `R2_PUBLIC_URL` is unset.
