import 'dotenv/config'
import { GetBucketCorsCommand, PutBucketCorsCommand, S3Client } from '@aws-sdk/client-s3'

function requireEnv(name: string): string {
  const val = process.env[name]?.trim()
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}. Set it in .env before running configure:r2-cors.`)
  }
  return val
}

const BUCKET = requireEnv('R2_BUCKET')
const ENDPOINT = requireEnv('R2_ENDPOINT')
const ACCESS_KEY_ID = requireEnv('R2_ACCESS_KEY_ID')
const SECRET_ACCESS_KEY = requireEnv('R2_SECRET_ACCESS_KEY')

const s3 = new S3Client({
  region: 'auto',
  endpoint: ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: ACCESS_KEY_ID,
    secretAccessKey: SECRET_ACCESS_KEY,
  },
})

const CORS_RULES = [
  {
    AllowedOrigins: ['*'],
    AllowedMethods: ['GET', 'HEAD', 'PUT', 'POST', 'DELETE'],
    AllowedHeaders: ['*'],
    ExposeHeaders: ['ETag', 'Content-Length', 'Content-Range', 'Accept-Ranges'],
    MaxAgeSeconds: 86400,
  },
]

async function main() {
  console.log(`Configuring R2 CORS rules for bucket "${BUCKET}" at ${ENDPOINT}...`)

  await s3.send(
    new PutBucketCorsCommand({
      Bucket: BUCKET,
      CORSConfiguration: {
        CORSRules: CORS_RULES,
      },
    }),
  )

  const verified = await s3.send(
    new GetBucketCorsCommand({
      Bucket: BUCKET,
    }),
  )

  console.log('R2 CORS configuration verified:')
  console.log(JSON.stringify(verified.CORSRules ?? [], null, 2))
}

main().catch((err) => {
  console.error('Failed to configure R2 CORS:', err)
  process.exit(1)
})
