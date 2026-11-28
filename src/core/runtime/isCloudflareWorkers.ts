/**
 * True while the OpenNext bundle is being built, and when the code is
 * actually executing inside a Cloudflare Worker.
 *
 * WORKERS_CI and OPEN_NEXT_BUILD are set only for the build. They are unset
 * on the live Worker, so the user agent is what keeps sharp out of uploads.
 */
export const isCloudflareWorkers = (): boolean => {
  if (process.env.WORKERS_CI === '1' || process.env.OPEN_NEXT_BUILD === '1') return true

  return globalThis.navigator?.userAgent === 'Cloudflare-Workers'
}
