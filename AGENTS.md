# `payload-reusablekit` — Universal AI Agent Guide

This repository is a modular **Payload CMS v3 + Next.js 16 + Cloudflare Workers (D1 SQLite & R2)** reusable starter foundation.

## Architecture Map
- `src/config/site.config.ts` — Single source of truth for site identity, language/RTL direction, branding, post slug strategy, and feature/module toggles.
- `src/config/env.ts` — Environment validation helpers (`getPayloadSecret`, `getCronSecret`, `getPreviewSecret`, `getR2PublicBaseUrl`).
- `src/config/modules.registry.ts` — Registers active optional modules from `src/modules/` into `payload.config.ts` and `Pages`.
- `src/core/` — Domain-agnostic CMS infrastructure (`access`, `admin`, `endpoints`, `fields`, `hooks`, `i18n`, `plugins`, `runtime`, `search`, `seo`, `storage`, `utilities`).
- `src/collections/` & `src/globals/` — Base starter collections (`Users`, `Media`, `Pages`, `Posts`, `Categories`) and globals (`Header`, `Footer`).
- `src/modules/` — Opt-in feature packs (`videos`, `audio`, `galleries`, `books`, `content-bundles`, `micro-posts`, `arabic-editorial`).
- `src/blocks/` — Decoupled Page Builder blocks (`core/` and optional `portal/`).
- `src/app/(frontend)/` — Independent Next.js App Router frontend & semantic Tailwind v4 tokens (`globals.css`).
- `src/app/(payload)/` — Payload Admin routes and themeable RTL/LTR `custom.scss`.

## Essential Commands (`pnpm` only)
- Dev server: `pnpm dev`
- Regenerate Payload types after schema edits: `pnpm generate:types`
- Regenerate Admin component import map: `pnpm generate:importmap`
- Type check: `pnpm exec tsc --noEmit`
- Lint & dead-code check: `pnpm lint && pnpm knip`
- Integration tests: `pnpm test:int`
- E2E tests: `pnpm test:e2e`
- Cloudflare Workers deploy: `pnpm deploy`

## Rules & Skills
- Permanent rules live in `.agents/rules/` (`payload-security.md`, `cloudflare-edge-d1.md`, `config-no-hardcoding.md`).
- Lifecycle and craft skills live in `.agents/skills/*/SKILL.md` (compatible with both Antigravity and Cursor).
