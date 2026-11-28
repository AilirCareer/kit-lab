import type { Payload } from 'payload'
import { draftMode, headers } from 'next/headers'

/**
 * Draft mode may only bypass published access while a live Payload user is present.
 * A leftover draft cookie after logout must not expose unpublished documents.
 */
export async function resolveDraftAccess(payload: Payload): Promise<{ draft: boolean }> {
  const draftState = await draftMode()
  if (!draftState.isEnabled) {
    return { draft: false }
  }

  try {
    const requestHeaders = await headers()
    const { user } = await payload.auth({ headers: requestHeaders })
    if (user) {
      return { draft: true }
    }
  } catch (error) {
    payload.logger.error({ err: error }, 'Error verifying user for draft access')
  }

  draftState.disable()
  return { draft: false }
}
