import type { GlobalAfterChangeHook } from 'payload'

import { revalidateTag } from 'next/cache'

export const revalidateHeader: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    try {
      payload.logger.info(`Revalidating header and footer`)
      revalidateTag('global_header', 'max')
      revalidateTag('global_footer', 'max')
    } catch {
      // Ignored outside Next.js request context
    }
  }

  return doc
}
