import type { PayloadRequest } from 'payload'
import { getPayload } from 'payload'

import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextRequest } from 'next/server'

import { getPreviewSecret } from '@/config/env'
import configPromise from '@payload-config'

export type PreviewSearchParams = {
  path: string
  previewSecret: string
}

function isSafeRelativePreviewPath(path: string): boolean {
  if (!path.startsWith('/')) return false
  // Protocol-relative and backslash forms must not become Location hosts
  if (path.startsWith('//') || path.includes('\\')) return false
  return true
}

export async function GET(req: NextRequest): Promise<Response> {
  const payload = await getPayload({ config: configPromise })

  const { searchParams } = new URL(req.url)

  const path = searchParams.get('path')
  const previewSecret = searchParams.get('previewSecret')

  const expectedSecret = getPreviewSecret()
  if (!expectedSecret || previewSecret !== expectedSecret) {
    return new Response('You are not allowed to preview this page', { status: 403 })
  }

  if (!path) {
    return new Response('Insufficient search params', { status: 404 })
  }

  if (!isSafeRelativePreviewPath(path)) {
    return new Response('This endpoint can only be used for relative previews', { status: 400 })
  }

  let user

  try {
    const authResult = await payload.auth({
      req: req as unknown as PayloadRequest,
      headers: req.headers,
    })
    user = authResult.user
  } catch (error) {
    payload.logger.error({ err: error }, 'Error verifying token for live preview')
    return new Response('You are not allowed to preview this page', { status: 403 })
  }

  const draft = await draftMode()

  if (!user) {
    draft.disable()
    return new Response('You are not allowed to preview this page', { status: 403 })
  }

  draft.enable()

  redirect(path)
}
