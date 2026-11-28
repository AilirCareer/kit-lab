---
name: nextjs-frontend-builder
description: Use when building a completely new, brand-specific Next.js frontend design, page layouts, navigation shell, or Page Builder blocks on top of payload-reusablekit without modifying CMS core internals.
---

# Build Independent Next.js Frontends

## Workflow
1. Treat `src/core/`, `src/collections/`, and module data schemas as backend contracts; build or replace UI exclusively in `src/app/(frontend)/`, `src/blocks/`, and `src/components/`.
2. Consult `ui-ux-pro-max`, `impeccable`, and `unslop` skills when designing custom typography, layout rhythm, and responsive accessibility.
3. Perform Payload queries in Server Components (`getPayload({ config: configPromise })`) and pass serializable DTOs to client components.
4. Use logical CSS utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start`, `end`) and `siteConfig.locale.direction` so layouts adapt cleanly across both `ltr` and `rtl`.
5. Register Page Builder blocks in `src/collections/Pages/index.ts` and `src/blocks/RenderBlocks.tsx`.
