/** Cloudflare Worker builds cannot use local file: SQLite, and pages render on request. */
export const skipStaticParams =
  !process.env.PAYLOAD_SECRET ||
  process.env.WORKERS_CI === '1' ||
  process.env.OPEN_NEXT_BUILD === '1'
