---
name: payload-test-validate-deploy
description: Use when verifying code quality, running Vitest integration tests, Playwright E2E checks, Payload type/importmap generation, OpenNext Cloudflare Worker build, and deploying safely.
---

# Test, Validate & Deploy

## Preflight Gate Checklist
1. **Regenerate Payload Artifacts:**
   ```powershell
   pnpm generate:types
   pnpm generate:importmap
   ```
2. **Static Analysis, Type Check & Dead Code:**
   ```powershell
   pnpm exec tsc --noEmit
   pnpm lint
   pnpm knip
   ```
3. **Hardcoding & Security Scan:**
   ```powershell
   node .agents/skills/payload-project-audit/scripts/scan-hardcoding.mjs src
   ```
4. **Vitest Integration Suite:**
   ```powershell
   pnpm test:int
   ```
5. **Cloudflare OpenNext Build & Deploy:**
   ```powershell
   pnpm exec opennextjs-cloudflare build
   node scripts/strip-local-media-from-cf-assets.mjs
   node scripts/patch-cf-windows-handler.mjs
   pnpm deploy
   ```
