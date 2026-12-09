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

function readEnvOrBinding(key: string, cfEnv?: Record<string, unknown>): string {
  const fromProcess = process.env[key]?.trim()
  if (fromProcess) return fromProcess
  const fromBinding = cfEnv?.[key]
  return typeof fromBinding === 'string' ? fromBinding.trim() : ''
}

export function getPayloadSecret(cfEnv?: Record<string, unknown>): string {
  const secret = readEnvOrBinding('PAYLOAD_SECRET', cfEnv)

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

export function getCronSecret(cfEnv?: Record<string, unknown>): string | null {
  const secret = readEnvOrBinding('CRON_SECRET', cfEnv)
  if (!secret || KNOWN_PLACEHOLDER_SECRETS.has(secret)) return null
  return secret
}

export function getPreviewSecret(cfEnv?: Record<string, unknown>): string | null {
  const secret = readEnvOrBinding('PREVIEW_SECRET', cfEnv)
  if (!secret || KNOWN_PLACEHOLDER_SECRETS.has(secret)) return null
  return secret
}

export function getR2PublicBaseUrl(cfEnv?: Record<string, unknown>): string {
  const raw =
    readEnvOrBinding('NEXT_PUBLIC_R2_PUBLIC_URL', cfEnv) ||
    readEnvOrBinding('R2_PUBLIC_URL', cfEnv)
  return raw.replace(/\/+$/, '')
}
