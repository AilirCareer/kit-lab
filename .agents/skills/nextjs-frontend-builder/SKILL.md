---
name: nextjs-frontend-builder
description: Use when building a completely new, brand-specific Next.js frontend design, page layouts, navigation shell, or Page Builder blocks on top of payload-reusablekit without modifying CMS core internals.
---

# Build Independent Next.js Frontends

## Workflow
1. Treat `src/core/`, `src/collections/`, and module data schemas as backend contracts; build or replace UI exclusively in `src/app/(frontend)/`, `src/blocks/`, and `src/components/`.
2. Consult `.agents/skills/ui-ux-pro-max/SKILL.md` (`scripts/search.py --design-system` and `references/quick-reference.md`) when designing custom typography, layout rhythm, contrast, and responsive accessibility.
3. Consume semantic tokens from `src/app/(frontend)/globals.css` (`--background`, `--card`, `--muted`, `--primary`, `--border`, `--ring`, `--duration-fast`, `--duration-base`). Never write `[#hex]` arbitrary color classes or hard-code `dir="rtl"` in components.
4. Perform Payload queries in Server Components (`getPayload({ config: configPromise })`) and pass serializable DTOs to client components.
5. Use logical CSS utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `rtl:rotate-180`) so layouts adapt cleanly across both `ltr` and `rtl` via `siteConfig.locale.direction`.
6. Register Page Builder blocks in `src/collections/Pages/index.ts` and `src/blocks/RenderBlocks.tsx`.
7. Verify with `pnpm lint:ui -- --strict` before wrapping up.
