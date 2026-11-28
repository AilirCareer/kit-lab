export interface R2ObjectBody {
  body: ReadableStream<Uint8Array>
  size: number
  httpEtag: string
  arrayBuffer(): Promise<ArrayBuffer>
}

export interface R2Bucket {
  get(key: string, options?: { range?: { offset: number; length?: number } }): Promise<R2ObjectBody | null>
}

export interface Env {
  VIDEO_BUCKET?: R2Bucket
  R2_PUBLIC_URL?: string
  ALLOWED_ORIGINS?: string
}

export interface SkipRange {
  start: number
  length: number
}

export interface RemuxMetadata {
  magic: string
  version: number
  headerLength: number
  totalOutputSize: number
  skipRanges: SkipRange[]
  headerBytes: Uint8Array
}
