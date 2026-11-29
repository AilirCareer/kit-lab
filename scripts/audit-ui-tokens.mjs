#!/usr/bin/env node
/**
 * UI Token & Direction Audit Script
 * Scans src/ for legacy brand colors, arbitrary hex classes, hard-coded dir="rtl",
 * physical direction classes, decorative backdrop-blur, and UI emoji glyphs.
 *
 * Usage:
 *   node scripts/audit-ui-tokens.mjs          # Print report (exit 0)
 *   node scripts/audit-ui-tokens.mjs --strict # Exit 1 on disallowed violations
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SRC_DIR = path.join(ROOT, 'src')
const strict = process.argv.includes('--strict')

const EXCLUDE_PATH_PARTS = ['payload-types.ts', 'migrations', 'importMap.js']
const HEX_CLASS_ALLOWLIST = new Set([
  'src/components/SocialIcons/index.tsx',
])

const LEGACY_HEX_RE = /#(?:6a0000|841919|8b1e1e|820000|0f4c81|1d64a3|0b3a63|c59b27)\b|rgba\(\s*106\s*,\s*0\s*,\s*0/gi
const ARBITRARY_HEX_RE = /\[#[0-9a-fA-F]{3,8}\]/g
const HARDCODED_RTL_RE = /dir\s*=\s*["'{]\s*['"]?rtl/g
const PHYSICAL_DIR_RE = /\b(?:ml|mr|pl|pr|border-l|border-r|rounded-l|rounded-r|text-left|text-right)-/g
const BACKDROP_BLUR_RE = /\bbackdrop-blur(?:-[a-z0-9]+)?\b/g
const EMOJI_RE = /[\u{26A0}\u{26A1}\u{2705}\u{274C}\u{1F300}-\u{1FAFF}]/gu

function walk(dir) {
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    const rel = path.relative(ROOT, full).replace(/\\/g, '/')
    if (EXCLUDE_PATH_PARTS.some((p) => rel.includes(p))) continue
    if (entry.isDirectory()) {
      results.push(...walk(full))
    } else if (/\.(ts|tsx|css|scss)$/.test(entry.name)) {
      results.push({ full, rel })
    }
  }
  return results
}

const files = walk(SRC_DIR)
const totals = {
  legacyHex: 0,
  arbitraryHex: 0,
  hardcodedRtl: 0,
  physicalDir: 0,
  backdropBlur: 0,
  emoji: 0,
}

const strictFailures = []

for (const { full, rel } of files) {
  const content = fs.readFileSync(full, 'utf8')
  const isCodeFile = /\.(ts|tsx)$/.test(rel)
  const legacyMatches = content.match(LEGACY_HEX_RE) || []
  const arbitraryMatches = content.match(ARBITRARY_HEX_RE) || []
  const rtlMatches = isCodeFile ? content.match(HARDCODED_RTL_RE) || [] : []
  const physicalMatches = isCodeFile ? content.match(PHYSICAL_DIR_RE) || [] : []
  const blurMatches = content.match(BACKDROP_BLUR_RE) || []
  const emojiMatches = rel.endsWith('.tsx') ? content.match(EMOJI_RE) || [] : []

  totals.legacyHex += legacyMatches.length
  if (!HEX_CLASS_ALLOWLIST.has(rel)) {
    totals.arbitraryHex += arbitraryMatches.length
  }
  totals.hardcodedRtl += rtlMatches.length
  totals.physicalDir += physicalMatches.length
  totals.backdropBlur += blurMatches.length
  totals.emoji += emojiMatches.length

  if (strict) {
    if (legacyMatches.length > 0) {
      strictFailures.push(`${rel}: ${legacyMatches.length} legacy brand hex(es)`)
    }
    if (!HEX_CLASS_ALLOWLIST.has(rel) && arbitraryMatches.length > 0) {
      strictFailures.push(`${rel}: ${arbitraryMatches.length} arbitrary [#hex] class(es)`)
    }
    if (rtlMatches.length > 0) {
      strictFailures.push(`${rel}: ${rtlMatches.length} hard-coded dir="rtl"`)
    }
    if (physicalMatches.length > 0) {
      strictFailures.push(`${rel}: ${physicalMatches.length} physical direction class(es)`)
    }
    if (emojiMatches.length > 0) {
      strictFailures.push(`${rel}: ${emojiMatches.length} UI emoji glyph(s)`)
    }
  }
}

console.log('UI Token & Direction Audit Summary:')
console.log(`  Legacy brand hexes:        ${totals.legacyHex}`)
console.log(`  Arbitrary [#hex] classes:  ${totals.arbitraryHex}`)
console.log(`  Hard-coded dir="rtl":      ${totals.hardcodedRtl}`)
console.log(`  Physical dir classes:      ${totals.physicalDir}`)
console.log(`  backdrop-blur usages:      ${totals.backdropBlur}`)
console.log(`  Emoji glyphs (.tsx):       ${totals.emoji}`)

if (strict && strictFailures.length > 0) {
  console.error('\nStrict UI audit failures:')
  for (const msg of strictFailures.slice(0, 50)) {
    console.error(`  - ${msg}`)
  }
  if (strictFailures.length > 50) {
    console.error(`  ... and ${strictFailures.length - 50} more files`)
  }
  process.exit(1)
}
