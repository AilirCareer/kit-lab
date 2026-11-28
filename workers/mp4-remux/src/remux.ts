import type { RemuxMetadata, SkipRange } from './types'

export function parseRemuxBinary(data: ArrayBuffer): RemuxMetadata | null {
  if (data.byteLength < 24) return null
  const view = new DataView(data)
  const magic = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  )
  if (magic !== 'REMX') return null

  const version = view.getUint32(4, false)
  const headerLength = view.getUint32(8, false)
  const totalOutputSize = Number(view.getBigUint64(12, false))
  const skipCount = view.getUint32(20, false)

  const expectedMinLen = 24 + skipCount * 16 + headerLength
  if (data.byteLength < expectedMinLen) return null

  const skipRanges: SkipRange[] = []
  let offset = 24
  for (let i = 0; i < skipCount; i++) {
    const sStart = Number(view.getBigUint64(offset, false))
    const sLen = Number(view.getBigUint64(offset + 8, false))
    skipRanges.push({ start: sStart, length: sLen })
    offset += 16
  }

  // Copy header bytes to avoid holding a reference to the whole file
  const headerBytes = new Uint8Array(data.slice(offset, offset + headerLength))

  return {
    magic,
    version,
    headerLength,
    totalOutputSize,
    skipRanges,
    headerBytes,
  }
}

/**
 * Maps an output media offset (offset relative to the end of progressive header)
 * to the exact source offset in the fragmented MP4 file.
 */
export function mapOutputRelToSource(
  outRel: number,
  skipRanges: SkipRange[],
): { srcOffset: number; skipIdx: number } {
  if (skipRanges.length === 0) {
    return { srcOffset: outRel, skipIdx: 0 }
  }

  let remaining = outRel

  for (let i = 0; i < skipRanges.length; i++) {
    const currentSkip = skipRanges[i]!
    const mediaStart = currentSkip.start + currentSkip.length
    const nextSkipStart = i + 1 < skipRanges.length ? skipRanges[i + 1]!.start : Infinity
    const sliceLen = nextSkipStart - mediaStart

    if (remaining < sliceLen) {
      return {
        srcOffset: mediaStart + remaining,
        skipIdx: i + 1,
      }
    }
    remaining -= sliceLen
  }

  const last = skipRanges[skipRanges.length - 1]!
  return {
    srcOffset: last.start + last.length + remaining,
    skipIdx: skipRanges.length,
  }
}

/**
 * Creates a TransformStream that filters out fragmented MP4 metadata blocks (moof, sidx, mdat headers)
 * according to the pre-computed skipRanges, streaming only raw media samples.
 */
export function createFilterTransformStream(
  initialSrcOffset: number,
  initialSkipIdx: number,
  skipRanges: SkipRange[],
  maxOutputBytes?: number,
  prefix?: Uint8Array | null,
): TransformStream<Uint8Array, Uint8Array> {
  let currentSrc = initialSrcOffset
  let skipIdx = initialSkipIdx
  let emittedBytes = 0

  return new TransformStream<Uint8Array, Uint8Array>({
    start(controller) {
      // Emit progressive header first, with proper backpressure for the rest
      if (prefix && prefix.byteLength > 0) controller.enqueue(prefix)
    },
    transform(chunk, controller) {
      if (maxOutputBytes !== undefined && emittedBytes >= maxOutputBytes) {
        return
      }

      let chunkOffset = 0
      const chunkLen = chunk.byteLength

      while (chunkOffset < chunkLen) {
        if (maxOutputBytes !== undefined && emittedBytes >= maxOutputBytes) {
          break
        }

        // Fast path: if all skips are behind us, emit the rest of the chunk
        if (skipIdx >= skipRanges.length) {
          const avail = chunkLen - chunkOffset
          const canTake = maxOutputBytes !== undefined ? Math.min(avail, maxOutputBytes - emittedBytes) : avail
          if (canTake > 0) {
            controller.enqueue(chunk.subarray(chunkOffset, chunkOffset + canTake))
            emittedBytes += canTake
            currentSrc += canTake
            chunkOffset += canTake
          }
          break
        }

        const skip = skipRanges[skipIdx]!
        const skipStart = skip.start
        const skipEnd = skip.start + skip.length

        // Case 1: We are before the next skip block -> Emit valid media bytes
        if (currentSrc < skipStart) {
          const bytesUntilSkip = skipStart - currentSrc
          const bytesInChunk = chunkLen - chunkOffset
          let toEmit = Math.min(bytesUntilSkip, bytesInChunk)

          if (maxOutputBytes !== undefined) {
            toEmit = Math.min(toEmit, maxOutputBytes - emittedBytes)
          }

          if (toEmit > 0) {
            controller.enqueue(chunk.subarray(chunkOffset, chunkOffset + toEmit))
            emittedBytes += toEmit
            currentSrc += toEmit
            chunkOffset += toEmit
          }

          // If we reached skip start, loop continues to Case 2
        }
        // Case 2: We are inside the skip block -> Drop bytes
        else if (currentSrc < skipEnd) {
          const bytesUntilSkipEnd = skipEnd - currentSrc
          const bytesInChunk = chunkLen - chunkOffset
          const toSkip = Math.min(bytesUntilSkipEnd, bytesInChunk)

          currentSrc += toSkip
          chunkOffset += toSkip

          if (currentSrc >= skipEnd) {
            skipIdx++
          }
        }
        // Case 3: We are past the current skip block -> Advance skip index
        else {
          skipIdx++
        }
      }
    },
  })
}
