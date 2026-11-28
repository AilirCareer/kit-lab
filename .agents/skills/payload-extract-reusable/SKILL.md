---
name: payload-extract-reusable
description: Use when classifying features from a working Payload project and extracting reusable collections, fields, hooks, admin components, or utilities into payload-reusablekit without breaking the source application.
---

# Extract Reusable Payload Features

Extract proven infrastructure from a production Payload project into `payload-reusablekit` cleanly and without modifying the source codebase.

## Classification Rubric
1. **Core Infrastructure (`src/core/`):** Storage/R2 engines, RBAC helpers, shared hooks/fields, search scoring, admin library & batch table cells, Edge shims.
2. **Optional Feature Modules (`src/modules/<name>/`):** Domain capabilities that can be toggled on/off per site (e.g., `videos`, `audio`, `galleries`, `books`, `content-bundles`).
3. **Frontend Implementation (`src/app/(frontend)/`, `src/blocks/`):** Visual layouts and styling kept independent per brand.
4. **Discard / Leave in Source:** One-off import scripts, data cleanups, `onInit` SQL hotfixes, hardcoded IDs.

## Extraction Workflow
1. **Never edit the source repository.** Work out-of-place inside the target starter.
2. **Check Reverse Dependencies:** Inspect all imports, Payload component string literals (`'@/...'`), CSS imports, and unit tests.
3. **Parameterize Before Moving:** Replace literal brand titles, domains, R2 URLs, category IDs, and secret fallbacks with `siteConfig` (`@/config/site.config`) and `@/config/env`.
4. **Register Modules Cleanly:** Export a `StarterModule` descriptor from `src/modules/<name>/index.ts` and wire it through `src/config/modules.registry.ts`.
5. **Verify:** Run `pnpm generate:types && pnpm generate:importmap && pnpm exec tsc --noEmit && pnpm test:int`.
