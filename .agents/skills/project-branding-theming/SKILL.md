---
name: project-branding-theming
description: Use when rebranding a payload-reusablekit project—updating site identity, Tailwind v4 CSS theme tokens, fonts, logos, PWA manifests, SEO OpenGraph defaults, and Payload Admin Panel styling (RTL/LTR).
---

# Manage Project Branding & Theming

## Single-Knob Design Token Contract
The starter kit ships with a pure-neutral zinc-based `oklch` design system defined in `src/app/(frontend)/globals.css`.

- **Rebranding via 1–2 tokens:** Adjust `--accent-h` (hue) and `--accent-c` (chroma) in `:root` (and `[data-theme='dark']` if needed) to shift `--primary` and `--ring` across the entire frontend without touching component files.
- **No raw hexes in components:** All frontend components must consume semantic tokens (`bg-background`, `bg-card`, `bg-muted`, `bg-primary`, `text-foreground`, `text-muted-foreground`, `border-border`). Run `pnpm lint:ui -- --strict` to enforce zero arbitrary `[#hex]` classes and zero legacy brand colors.

## Workflow
1. Edit `src/config/site.config.ts`: update `identity` (`name`, `shortName`, `tagline`, `domain`, `defaultDescription`), `locale` (`defaultLanguage`, `supportedLanguages`, `direction`, `timezone`), and `branding` colors/asset URLs.
2. Replace brand images inside `public/branding/` (`logo-light.svg`, `logo-dark.svg`, `icon.svg`) and update PWA assets (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon.*`, `public/manifest.webmanifest`, `public/admin.webmanifest`, `public/offline.html`).
3. Update semantic Tailwind CSS v4 tokens in `src/app/(frontend)/globals.css` (`--accent-h`, `--accent-c`, `--primary`, `--primary-foreground`, `--ring`, `--header-*`, `[data-theme='dark']`) and conditional font loaders in `src/app/(frontend)/layout.tsx`.
4. Update admin panel CSS custom properties (`--theme-brand-500`, `--theme-brand-600`, `--theme-brand-700`, `--theme-brand-fg`, `--admin-font-family`) in `src/app/(payload)/custom.scss`, then inspect `/admin` in both light and dark modes.
5. Verify with `pnpm lint:ui -- --strict` and `pnpm exec tsc --noEmit`.
