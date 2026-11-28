# Cloudflare Workers, D1 & R2 Rules

Apply these rules across `src/**`, `next.config.ts`, `wrangler.jsonc`, and `scripts/**`:

1. **No Top-Level Native `sharp`:** Never `import 'sharp'` at the top level of any file reachable by Worker bundles. Gate Node-only `sharp` loading behind `isCloudflareWorkers()` (`@/core/runtime/isCloudflareWorkers` + `loadSharp.node.ts`) so `@opennextjs/cloudflare` bundles stay clean.
2. **Respect D1 Bound-Parameter Limits:** Keep SQLite/D1 queries compact (chunk large `in` ID arrays and cap multi-token search `LIKE` clauses as implemented in `src/core/search/searchUtils.ts`).
3. **Use Drizzle Migrations, Never `onInit` SQL Hacks:** Never put `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE`, or ID-specific data patches inside `payload.config.ts` `onInit`. Use standard Payload Drizzle migrations (`pnpm payload migrate:create`).
4. **Direct-to-R2 Upload Registration:** When registering files already uploaded directly to R2 via multipart signed URLs, pass `context: { skipCloudStorage: true }` and omit `url` from `payload.create({ data })` so Workers never re-fetch large files into memory.
5. **Portable Windows OpenNext Patcher:** Never hardcode local machine paths inside `scripts/patch-cf-windows-handler.mjs`; always derive the root dynamically from `path.resolve('.')`.
