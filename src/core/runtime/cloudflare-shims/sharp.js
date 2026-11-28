const unsupported = () => {
  throw new Error('sharp is not available on Cloudflare Workers')
}

const sharp = Object.assign(unsupported, {
  cache: unsupported,
  concurrency: unsupported,
  counters: unsupported,
  simd: unsupported,
})

export default sharp
