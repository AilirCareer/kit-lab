---
name: cloudflare-d1-r2-setup
description: Use when provisioning and configuring Cloudflare D1 SQLite databases, R2 buckets, S3 API credentials, CORS policies, Custom Domain CDN URLs, or the optional mp4-remux Cloudflare Worker.
---

# Configure Cloudflare D1 & R2 Storage

## Workflow
1. **D1 Database:** Create via `npx wrangler d1 create <project-db>`, update `wrangler.jsonc` (`name`, `database_name`, `database_id`, `WORKER_SELF_REFERENCE.service`), generate migration (`pnpm payload migrate:create`), and apply (`npx wrangler d1 migrations apply <project-db> --remote`).
2. **R2 Bucket & S3 API Token:** Set `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL`, and `NEXT_PUBLIC_R2_PUBLIC_URL` in `.env` and Cloudflare Worker secrets.
3. **CORS Policy:** Run `pnpm configure:r2-cors` so browser multipart `PUT` uploads from `/admin` expose `ETag`, `Content-Length`, `Content-Range`, and `Accept-Ranges`.
4. **Image Resizing & Remux Worker:** Enable `NEXT_PUBLIC_ENABLE_CF_TRANSFORMS=true` and `NEXT_PUBLIC_CF_TRANSFORM_ZONE` only when Cloudflare Image Transformations are active. For HLS MP4 downloads, configure `workers/mp4-remux/wrangler.jsonc` and deploy with `REMUX_WORKER_URL`.
