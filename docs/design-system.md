# Design System

`payload-reusablekit` uses a **pure-neutral, minimal, token-driven** base UI/UX across both the Next.js frontend and the Payload CMS Admin Panel. It is intentionally unbranded out of the box so new projects can adopt their own visual identity in minutes.

## 1. Color Tokens (`src/app/(frontend)/globals.css`)

All surface, text, border, and interactive colors are defined as CSS custom properties in `oklch` inside `:root` (light mode) and `[data-theme='dark']` (dark mode).

### Single-Knob Rebranding
To apply a brand accent across the entire frontend, update the two accent parameters in `:root` (and optionally `[data-theme='dark']`):

```css
:root {
  --accent-h: 285;   /* Hue (0–360) */
  --accent-c: 0.005; /* Chroma (0 = pure neutral, 0.15–0.22 = vivid accent) */
}
```

`--primary` and `--ring` derive directly from `--accent-h` and `--accent-c`. Ensure `--primary` and `--primary-foreground` maintain at least **4.5:1** contrast.

### Semantic Surface & Feedback Tokens
- Surfaces: `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`
- Interactive: `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`
- Borders & Focus: `--border`, `--input`, `--ring`
- Status: `--success` / `--success-foreground`, `--warning` / `--warning-foreground`, `--destructive` / `--destructive-foreground`
- Header: `--header-bg`, `--header-border`, `--header-text`, `--header-text-muted`, `--header-input-bg`, `--header-dropdown-bg`

## 2. Admin Panel Tokens (`src/app/(payload)/custom.scss`)

The Payload Admin Panel uses neutral brand variables (`--theme-brand-500`, `--theme-brand-600`, `--theme-brand-700`, `--theme-brand-fg`) paired with Payload's native `--theme-elevation-*`, `--theme-success-*`, `--theme-warning-*`, and `--theme-error-*` variables. Both light and dark modes preserve ≥ 4.5:1 contrast on primary buttons (`#ffffff` on `#18181b` in light mode; `#09090b` on `#fafafa` in dark mode).

## 3. Typography & Conditional Fonts

- **Latin:** `GeistSans` (`--font-geist-sans`) and `GeistMono` (`--font-geist-mono`) via `geist/font`.
- **Arabic:** `Noto_Sans_Arabic` (`--font-noto-arabic`) loaded conditionally in `src/app/(frontend)/layout.tsx` only when `'ar'` is in `siteConfig.locale.supportedLanguages` (and `preload` is enabled only when `defaultLanguage === 'ar'`). Applied automatically to `[dir='rtl']` and `:lang(ar)`.
- **Editorial / Quranic font:** `Amiri` (`--font-amiri`) loads with `preload: false` only when `siteConfig.features.modules.arabicEditorial` is `true`.
- **Reading scale:** Base body size `1rem` (`16px`), line height `1.6`, prose max width `68ch`.

## 4. Shape, Elevation & Motion

- `--radius: 0.5rem` (`--radius-sm` through `--radius-xl` derived automatically)
- Elevation via crisp `1px` `border-border` strokes and two restrained shadow levels (`--shadow-sm`, `--shadow-md`)
- Motion tokens: `--duration-fast: 150ms`, `--duration-base: 200ms`, `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`
- Global `@media (prefers-reduced-motion: reduce)` disables animations and transitions automatically.

## 5. Bidirectional Layout (LTR & RTL)

- Direction is controlled solely by `siteConfig.locale.direction` on the root `<html>` element (or per-document language helpers where content language differs from site language).
- Components must **never** hard-code `dir="rtl"`.
- Always use CSS logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s-*`, `border-e-*`, `rounded-s-*`, `rounded-e-*`, `text-start`, `text-end`) and `rtl:rotate-180` on directional arrows/chevrons.

## 6. Guardrails & Anti-Patterns

- **No `[#hex]` arbitrary Tailwind classes** in components (allowlist: third-party platform hover colors in `src/components/SocialIcons/index.tsx`).
- **No decorative `backdrop-blur` or decorative gradients** (dark photo-legibility scrims only where white text overlays images).
- **No UI emoji glyphs** — use `lucide-react` SVG icons with `aria-label` on icon-only controls and ≥ 44×44px touch targets.
- Enforce automatically via:

```bash
pnpm lint:ui -- --strict
```
