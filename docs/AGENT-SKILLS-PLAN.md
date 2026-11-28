# Agent Skills & AI Workflow Plan

**Target Repository:** `C:\Users\Admin\Desktop\DEV\payload-reusablekit`  
**Compatible Agents:** Antigravity & Cursor (Open Agent Skills Standard)

This plan specifies the permanent project rules and the specialized Agent Skills suite that automate scaffolding, schema design, frontend construction, theming, infrastructure provisioning, and deployment for projects built on `payload-reusablekit`.

---

## 1. Cross-Agent Standard: Cursor + Antigravity Interoperability

Both **Antigravity** and **Cursor** discover and apply customizations under the open `.agents/` standard and root instruction files:

| Mechanism | File / Directory Location | Loading Behavior | Best Used For |
| :--- | :--- | :--- | :--- |
| **Universal Project Instructions** | `AGENTS.md` (repo root) | Always loaded at session start | Architecture map, commands, non-negotiable security & Cloudflare constraints |
| **Modular Permanent Rules** | `.agents/rules/*.md` (and optional `.cursor/rules/*.mdc` symlinks/mirrors if needed) | Always-on or glob-scoped (`src/collections/**`, `src/app/(frontend)/**`) | Enforcing coding patterns, Drizzle/D1 safety, zero hardcoding |
| **On-Demand Skills** | `.agents/skills/<skill-name>/SKILL.md` | Progressive disclosure (only `name` & `description` loaded initially; full `SKILL.md` + `references/` + `scripts/` loaded when matched) | Multi-step workflows, runbooks, scaffolding, audits, migrations |

### Required `SKILL.md` Structure (Open Standard)
```text
.agents/skills/<skill-name>/
├── SKILL.md           # Required YAML frontmatter (`name`, `description`) + actionable runbook
├── references/        # Optional deep technical specs, checklists, templates (loaded on demand)
└── scripts/           # Optional deterministic validation/scaffold scripts (Node/Python)
```

---

## 2. Permanent Rules vs. Specialized Skills Split

Putting everything into `AGENTS.md` bloats the context window. Only universal invariants belong in permanent rules; multi-step procedures belong in skills.

### 2.1 Permanent Project Rules (`AGENTS.md` & `.agents/rules/`)

| Rule File | Scope | Non-Negotiable Constraints Enforced |
| :--- | :--- | :--- |
| `AGENTS.md` | Global (always on) | Repo layout (`core/` vs `modules/` vs `collections/` vs `blocks/`), package manager (`pnpm`), required post-edit & hygiene commands (`pnpm generate:types`, `pnpm generate:importmap`, `pnpm knip`), pointer to `.agents/skills/` |
| `.agents/rules/payload-security.md` | `src/collections/**`, `src/endpoints/**`, `src/hooks/**`, `src/app/**/api/**` | 1. Always pass `overrideAccess: false` when passing `user` to Local API.<br>2. Always pass `req` to nested Local API calls inside hooks.<br>3. Guard `afterChange` updates with `req.context` flags to prevent infinite loops.<br>4. Never hardcode fallback secrets (`PAYLOAD_SECRET`, `CRON_SECRET`, `PREVIEW_SECRET`).<br>5. Access helpers must fail closed (never default missing `role` to `'admin'`). |
| `.agents/rules/cloudflare-edge-d1.md` | `src/**`, `next.config.ts`, `scripts/**` | 1. Never top-level `import 'sharp'` in files reachable by Worker bundles; use `isCloudflareWorkers()` + `loadSharp.node.ts`.<br>2. Respect D1 bound parameter limits (chunk `in` arrays, cap multi-token `LIKE` clauses).<br>3. Never add raw `CREATE TABLE` / `ALTER TABLE` or ID-specific hotfixes in `payload.config.ts` `onInit`; use Drizzle migrations.<br>4. Pass `context: { skipCloudStorage: true }` and omit `url` when registering direct-to-R2 multipart uploads. |
| `.agents/rules/config-no-hardcoding.md` | Entire codebase | 1. Never hardcode domain names, site titles, brand hex colors, or R2 bucket URLs in code or components; read from `src/config/site.config.ts` or `process.env`.<br>2. Never hardcode numeric DB IDs (e.g., category IDs `1..8`, post IDs) in hooks, table cells, or search filters. |

### 2.2 Existing Skills Evaluation (`payload-core/.agents/skills/`)
`payload-core` currently ships 4 valuable third-party/reference skills:
- **`payload`** (`SKILL.md` + `reference/*`): Retain as-is in `payload-reusablekit/.agents/skills/payload/`.
- **`ui-ux-pro-max`**, **`unslop`**, **`impeccable`**: Retain for frontend design craft, RTL polish, and accessibility hardening (ensuring `impeccable` and `ui-ux-pro-max` are referenced when `nextjs-frontend-builder` runs).

---

## 3. Specialized Lifecycle Agent Skills (9 Skills)

### Skill 1: `payload-project-audit`
- **Path:** `.agents/skills/payload-project-audit/SKILL.md`
- **Frontmatter Description:** `Use when auditing an existing Payload CMS + Next.js repository to inventory collections, globals, custom admin UI, endpoints, plugins, storage/DB setup, coupling hotspots, and technical debt before refactoring or extraction.`
- **Workflow & Responsibilities:**
  1. Scan `package.json`, `payload.config.ts`, `next.config.ts`, `wrangler.jsonc`, and `src/` tree.
  2. Flag hardcoded secrets, hardcoded domain strings, raw SQL in `onInit`, `Local API` security bugs (`user` without `overrideAccess: false`), missing `req` in hook transactions, and role fallbacks.
  3. Map cross-collection relationships (`join`, `relationship`, `contentBundle`), custom endpoints, and Next.js cache revalidation tags.
  4. Output a structured audit report following the `references/audit-checklist.md` template.
- **Bundled Assets:** `references/audit-checklist.md`, `scripts/scan-hardcoding.mjs` (greps for hardcoded domains, hex colors, numeric IDs, and fallback secrets).

### Skill 2: `payload-extract-reusable`
- **Path:** `.agents/skills/payload-extract-reusable/SKILL.md`
- **Frontmatter Description:** `Use when classifying features from a working Payload project and extracting reusable collections, fields, hooks, admin components, or utilities into payload-reusablekit without breaking the source application.`
- **Workflow & Responsibilities:**
  1. Classify target files into Core Infrastructure, Optional Module, Frontend UI, or Infra Config using `references/classification-rubric.md`.
  2. Check all imports and reverse dependencies (admin components, table cells, endpoints, hooks, migrations, CSS).
  3. Extract out-of-place into `src/core/` or `src/modules/<name>/`, parameterizing site identity, domain URLs, and collection slugs via `site.config.ts`.
  4. Verify `payload generate:types`, `payload generate:importmap`, and `tsc --noEmit` without modifying the source project.
- **Bundled Assets:** `references/classification-rubric.md`, `references/parameterization-patterns.md`.

### Skill 3: `payload-scaffold-project`
- **Path:** `.agents/skills/payload-scaffold-project/SKILL.md`
- **Frontmatter Description:** `Use when creating a new independent website or web application from payload-reusablekit, configuring site.config.ts, selecting optional modules, and initializing clean project metadata and migrations.`
- **Workflow & Responsibilities:**
  1. Gather project inputs (site name, domain, language/direction `ar`/`rtl` vs `en`/`ltr`, brand primary color, and needed modules from `videos`, `audio`, `galleries`, `books`, `content-bundles`, `micro-posts`, `arabic-editorial`).
  2. Update `package.json` (`name`), `src/config/site.config.ts`, `wrangler.jsonc`, and `.env` (generating fresh random `PAYLOAD_SECRET`, `CRON_SECRET`, `PREVIEW_SECRET`).
  3. Prune disabled optional modules or keep them off in `site.config.ts`, clear starter `src/migrations/`, and generate fresh initial Drizzle migration + types + import map.
- **Bundled Assets:** `references/scaffold-checklist.md`, `scripts/init-new-project.mjs` (interactive/CLI config & secret generator).

### Skill 4: `payload-schema-designer`
- **Path:** `.agents/skills/payload-schema-designer/SKILL.md`
- **Frontmatter Description:** `Use when designing and implementing new Payload collections, globals, custom fields, hooks, RBAC access rules, stats endpoints, or search indexing in a payload-reusablekit project.`
- **Workflow & Responsibilities:**
  1. Design normalized fields using shared factories (`createSlugField`, `createSeoTab`, `createRevalidateHooks`, `MediaPickerField` for uploads).
  2. Apply RBAC access helpers (`anyone`, `authenticated`, `authenticatedOrPublished`, `isAdmin`, `isAdminOrEditor`) and explicit `defaultPopulate`.
  3. Add custom table cells (`TitleCell`, `ThumbnailCell`, `StatusBadgeCell`, `DateCell`) and register the collection in `src/config/modules.registry.ts` (and optionally `searchPlugin` + `beforeSync` extractor).
  4. Run `pnpm generate:types`, `pnpm generate:importmap`, and create a Drizzle migration.
- **Bundled Assets:** `references/collection-template.ts`, `references/d1-schema-gotchas.md` (SQLite column types, indexing, `join` fields, D1 parameter limits).

### Skill 5: `nextjs-frontend-builder`
- **Path:** `.agents/skills/nextjs-frontend-builder/SKILL.md`
- **Frontmatter Description:** `Use when building a completely new, brand-specific Next.js frontend design, page layouts, navigation shell, or Page Builder blocks on top of payload-reusablekit without modifying CMS core internals.`
- **Workflow & Responsibilities:**
  1. Establish the project's visual design system (typography, layout rhythm, component styling in `src/app/(frontend)/globals.css`), delegating aesthetic craft to `ui-ux-pro-max` / `impeccable` / `unslop` skills when appropriate.
  2. Create or customize frontend Header, Footer, archive cards, and detail pages inside `src/app/(frontend)/` and `src/blocks/`.
  3. Ensure complete RTL/LTR logical CSS properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start`/`end`) and responsive mobile support.
  4. Keep Payload data-fetching isolated in Server Components or query modules (`src/core/queries/`), passing typed DTOs to client components.
- **Bundled Assets:** `references/frontend-boundaries.md`, `references/block-component-pattern.md`.

### Skill 6: `payload-nextjs-integration`
- **Path:** `.agents/skills/payload-nextjs-integration/SKILL.md`
- **Frontmatter Description:** `Use when wiring Next.js App Router pages, Server Actions, Route Handlers, draft Live Preview, on-demand ISR revalidation, dynamic sitemaps, or search endpoints to Payload CMS.`
- **Workflow & Responsibilities:**
  1. Wire Server Components using `getPayload({ config: configPromise })`, `resolveDraftAccess()`, and React `cache()` with `overrideAccess: draft`.
  2. Configure `generatePreviewPath`, `<LivePreviewListener />`, and `<AdminBar />` for live draft editing.
  3. Wire collection `afterChange` / `afterDelete` hooks via `createRevalidateHooks` and update sitemap XML routes under `src/app/(frontend)/(sitemaps)/`.
  4. Implement paginated client APIs (clamped via `clampPagination`) and hook custom collections into `/api/search`.
- **Bundled Assets:** `references/local-api-query-patterns.md`, `references/live-preview-wiring.md`.

### Skill 7: `project-branding-theming`
- **Path:** `.agents/skills/project-branding-theming/SKILL.md`
- **Frontmatter Description:** `Use when rebranding a payload-reusablekit project—updating site identity, Tailwind v4 CSS theme tokens, fonts, logos, PWA manifests, SEO OpenGraph defaults, and Payload Admin Panel styling (RTL/LTR).`
- **Workflow & Responsibilities:**
  1. Update `src/config/site.config.ts` (brand names, domain, timezone, direction `rtl`/`ltr`, primary color).
  2. Replace assets in `public/branding/` (`logo-light.png`, `logo-dark.png`, `icon.png`, `favicon.*`, `og-image.png`, `icon-192.png`, `icon-512.png`) and update `public/manifest.webmanifest` + `public/admin.webmanifest`.
  3. Update `src/app/(frontend)/globals.css` theme tokens and `src/app/(frontend)/layout.tsx` Google Font loaders.
  4. Update `src/app/(payload)/custom.scss` CSS custom properties (`--theme-brand-500/600/700`, `--admin-font-family`) and verify both light and dark modes in `/admin`.
- **Bundled Assets:** `references/branding-asset-checklist.md`.

### Skill 8: `cloudflare-d1-r2-setup`
- **Path:** `.agents/skills/cloudflare-d1-r2-setup/SKILL.md`
- **Frontmatter Description:** `Use when provisioning and configuring Cloudflare D1 SQLite databases, R2 buckets, S3 API credentials, CORS policies, Custom Domain CDN URLs, or the optional mp4-remux Cloudflare Worker.`
- **Workflow & Responsibilities:**
  1. Guide/run Wrangler D1 creation (`wrangler d1 create <db>`), update `wrangler.jsonc` (`database_name`, `database_id`, `service` name), and apply Drizzle migrations locally and remotely.
  2. Configure R2 bucket, S3 API token (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`), `R2_PUBLIC_URL`, and apply CORS rules via `pnpm configure:r2-cors` so direct browser multipart PUTs expose `ETag`.
  3. Configure `NEXT_PUBLIC_ENABLE_CF_TRANSFORMS` only when `/cdn-cgi/image/` is enabled on the target Cloudflare zone.
  4. Optionally configure and deploy `workers/mp4-remux` if the `videos` HLS module is enabled.
- **Bundled Assets:** `references/r2-cors-policy.json`, `references/wrangler-secrets-guide.md`.

### Skill 9: `payload-test-validate-deploy`
- **Path:** `.agents/skills/payload-test-validate-deploy/SKILL.md`
- **Frontmatter Description:** `Use when verifying code quality, running Vitest integration tests, Playwright E2E checks, Payload type/importmap generation, OpenNext Cloudflare Worker build, and deploying safely.`
- **Workflow & Responsibilities:**
  1. Run schema, type, lint, and dead-code checks: `pnpm generate:types && pnpm generate:importmap && pnpm exec tsc --noEmit && pnpm lint && pnpm knip`.
  2. Run Vitest suite (`pnpm test:int`, including `r2DirectUpload.int.spec.ts`, `searchUtils.int.spec.ts`, active module specs such as `videoHlsMatcher.int.spec.ts`, and collection/API specs).
  3. Validate Cloudflare OpenNext build (`pnpm preview` / `opennextjs-cloudflare build`), ensuring `strip-local-media-from-cf-assets.mjs` and `patch-cf-windows-handler.mjs` succeed with zero `sharp`/`drizzle-kit` bundle leaks.
  4. Run Playwright E2E smoke tests (`pnpm test:e2e`) covering `/admin` login, media upload/picker, frontend rendering, and `/api/search` before running `pnpm deploy`.
- **Bundled Assets:** `references/preflight-release-checklist.md`.
