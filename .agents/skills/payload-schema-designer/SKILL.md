---
name: payload-schema-designer
description: Use when designing and implementing new Payload collections, globals, custom fields, hooks, RBAC access rules, stats endpoints, or search indexing in a payload-reusablekit project.
---

# Design Payload Collections & Schemas

## Workflow
1. Create custom collections under `src/collections/<Name>/` or toggleable packs under `src/modules/<module>/`.
2. Reuse core primitives:
   - Access helpers from `@/core/access/` (`anyone`, `authenticated`, `authenticatedOrPublished`, `isAdmin`, `isAdminOrEditor`, `isAdminOrSelf`) — never fallback missing roles to `'admin'`.
   - `createRevalidateHooks()` from `@/core/hooks/createRevalidateHooks`.
   - `MediaPickerField` (`@/core/admin/MediaLibrary/MediaPickerField`) and batching `TableCells` (`TitleCell`, `ThumbnailCell`, `StatusBadgeCell`, `DateCell`).
   - `tLabel(en, ar)` from `@/core/i18n` for bilingual labels.
3. Define explicit `defaultPopulate` to avoid D1 query bloat, and index filter/sort columns.
4. Register optional modules in `src/config/modules.registry.ts` and update `@/core/search/` if indexed.
5. Always run `pnpm generate:types && pnpm generate:importmap && pnpm exec tsc --noEmit` after schema edits.
