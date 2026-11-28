import { describe, expect, it } from 'vitest'
import {
  findBestMatchingVideo,
  formatDeterministicHlsFolderKeyFromName,
  hasHlsStream,
  type MatchableVideoCandidate,
} from '@/modules/videos/lib/videoHlsMatcher'

describe('videoHlsMatcher & deterministic folder key', () => {
  it('generates stable, collision-resistant ASCII R2 folder keys for Arabic folder names', () => {
    const key1a = formatDeterministicHlsFolderKeyFromName(
      '(1) كلمة آية الله عيسى قاسم - 1 شهر رمضان 1442 هـ',
    )
    const key1b = formatDeterministicHlsFolderKeyFromName(
      'كلمة اية الله عيسى قاسم - 1 شهر رمضان 1442 هـ',
    )
    const key2 = formatDeterministicHlsFolderKeyFromName(
      '(2) كلمة آية الله عيسى قاسم - 2 شهر رمضان 1442 هـ',
    )

    expect(key1a).toMatch(/^hls\/pkg-[0-9a-f]{16}/)
    expect(key1a).toBe(key1b)
    expect(key2).not.toBe(key1a)
    expect(key1a).toMatch(/^hls\/[a-zA-Z0-9._-]+$/)
  })

  it('detects whether a candidate already has an uploaded HLS masterUrl', () => {
    expect(
      hasHlsStream({
        id: 1,
        hlsStream: { masterUrl: 'https://media.example/hls/video-1/master.m3u8' },
      }),
    ).toBe(true)
    expect(hasHlsStream({ id: 2, hlsStream: { masterUrl: '   ' } })).toBe(false)
    expect(hasHlsStream({ id: 3, hlsStream: null })).toBe(false)
    expect(hasHlsStream(null)).toBe(false)
  })

  it('matches by deterministic folderKey even if title changed, normalizes Arabic, and prefers HLS candidates', () => {
    const folderName = '(1) كلمة آية الله قاسم - ١ شهر رمضان'
    const folderKey = formatDeterministicHlsFolderKeyFromName(folderName)

    const byKeyCandidates: MatchableVideoCandidate[] = [
      {
        id: 10,
        title: 'عنوان معدل يدوياً في قاعدة البيانات',
        hlsStream: {
          folderKey,
          masterUrl: `https://media.example/${folderKey}/master.m3u8`,
        },
      },
    ]
    expect(findBestMatchingVideo(folderName, folderKey, byKeyCandidates)?.id).toBe(10)

    // Arabic normalization (أ/آ -> ا, ة -> ه, ى -> ي, ١ -> 1, leading (1))
    const normalizedCandidates: MatchableVideoCandidate[] = [
      {
        id: 20,
        title: 'كلمه ايه الله قاسم - 1 شهر رمضان',
        hlsStream: {
          masterUrl: 'https://media.example/hls/video-20/master.m3u8',
        },
      },
    ]
    expect(findBestMatchingVideo(folderName, '', normalizedCandidates)?.id).toBe(20)

    // When duplicate titles exist, prefer candidate with existing HLS stream
    const duplicateCandidates: MatchableVideoCandidate[] = [
      {
        id: 30,
        title: 'كلمة اية الله قاسم - 1 شهر رمضان',
        hlsStream: null,
      },
      {
        id: 31,
        title: 'كلمة آية الله قاسم - 1 شهر رمضان',
        hlsStream: {
          masterUrl: 'https://media.example/hls/video-31/master.m3u8',
        },
      },
    ]
    expect(findBestMatchingVideo(folderName, '', duplicateCandidates)?.id).toBe(31)
  })
})
