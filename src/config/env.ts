const KNOWN_PLACEHOLDER_SECRETS = new Set([
  '',
  'replace-with-a-random-32-byte-secret',
  'replace-with-a-random-cron-secret',
  'replace-with-a-random-preview-secret',
  'YOUR_SECRET_HERE',
])

const isProductionRuntime = (): boolean =>
  process.env.NODE_ENV === 'production' &&
  !process.argv.some((arg) => arg.includes('generate') || arg.includes('migrate')) &&
  process.env.NEXT_PHASE !== 'phase-production-build'

export function getPayloadSecret(): string {
  const secret = process.env.PAYLOAD_SECRET?.trim() || ''

  if (!secret || KNOWN_PLACEHOLDER_SECRETS.has(secret)) {
    if (isProductionRuntime()) {
      throw new Error(
        'PAYLOAD_SECRET must be set to a cryptographically random value in production.',
      )
    }
    return 'dev-only-payload-secret-do-not-use-in-prod'
  }

  return secret
}

export function getCronSecret(): string | null {
  const secret = process.env.CRON_SECRET?.trim() || ''
  if (!secret || KNOWN_PLACEHOLDER_SECRETS.has(secret)) return null
  return secret
}

export function getPreviewSecret(): string | null {
  const secret = process.env.PREVIEW_SECRET?.trim() || ''
  if (!secret || KNOWN_PLACEHOLDER_SECRETS.has(secret)) return null
  return secret
}

export function getR2PublicBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim() || process.env.R2_PUBLIC_URL?.trim() || ''
  return raw.replace(/\/+$/, '')
}
