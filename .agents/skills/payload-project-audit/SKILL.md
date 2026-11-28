---
name: payload-project-audit
description: Use when auditing an existing Payload CMS + Next.js repository to inventory collections, globals, custom admin UI, endpoints, plugins, storage/DB setup, coupling hotspots, and technical debt before refactoring or extraction.
---

# Payload Project Audit

Systematically inspect an existing Payload CMS + Next.js repository before extracting reusable foundations or refactoring schemas.

## Audit Workflow
1. **Run Automated Secret & Hardcoding Scan:**
   ```powershell
   node .agents/skills/payload-project-audit/scripts/scan-hardcoding.mjs src
   ```
2. **Inventory Architecture Layers:**
   - `package.json`, `next.config.ts`, `wrangler.jsonc`: inspect DB adapters, storage adapters, Edge/Workers shims, and stale template artifacts.
   - `src/payload.config.ts`: check `collections`, `globals`, `plugins`, root `endpoints`, `onInit` logic, and fallback `secret` strings.
   - Collections & Globals: verify `access` helpers (`overrideAccess`, missing-role fallback), `hooks` (`req` threading, `req.context` guards), and cross-collection `join`/`relationship` coupling.
   - Custom Admin UI & Endpoints: inspect `BeforeDashboard`, navigation components, table cells, and custom API routes for hardcoded collection slugs or DB IDs.
   - Media, Upload & Search: inspect storage URL generation, direct-to-R2 multipart flows, and search token/parameter limits.
3. **Report Verified Findings Only:** Document exact file paths and line numbers distinguishing verified observations from recommendations.
