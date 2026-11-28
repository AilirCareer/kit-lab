---
name: project-branding-theming
description: Use when rebranding a payload-reusablekit project—updating site identity, Tailwind v4 CSS theme tokens, fonts, logos, PWA manifests, SEO OpenGraph defaults, and Payload Admin Panel styling (RTL/LTR).
---

# Manage Project Branding & Theming

## Workflow
1. Edit `src/config/site.config.ts`: update `identity` (`name`, `shortName`, `tagline`, `domain`, `defaultDescription`), `locale` (`defaultLanguage`, `supportedLanguages`, `direction`, `timezone`), and `branding` colors/asset URLs.
2. Replace brand images inside `public/branding/` (`logo-light.svg`, `logo-dark.svg`, `icon.svg`) and update PWA assets (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon.*`, `public/manifest.webmanifest`, `public/admin.webmanifest`, `public/offline.html`).
3. Update semantic Tailwind CSS v4 tokens in `src/app/(frontend)/globals.css` (`--primary`, `--primary-foreground`, `--ring`, `--header-*`, `[data-theme='dark']`) and font loaders in `src/app/(frontend)/layout.tsx`.
4. Update admin panel CSS custom properties (`--theme-brand-500`, `--theme-brand-600`, `--theme-brand-700`, `--admin-font-family`) in `src/app/(payload)/custom.scss`, then inspect `/admin` in both light and dark modes.
