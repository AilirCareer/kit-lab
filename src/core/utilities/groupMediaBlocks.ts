import type { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'

import type { Media } from '@/payload-types'
import { isLightboxImageResource } from '@/core/utilities/isLightboxImage'

type LexicalNode = DefaultTypedEditorState['root']['children'][number]

export type ArticleGalleryFields = {
  blockType: 'articleGallery'
  items: Media[]
}

function isMediaBlockNode(node: LexicalNode): boolean {
  const candidate = node as { type?: string; fields?: { blockType?: string } }
  return candidate.type === 'block' && candidate.fields?.blockType === 'mediaBlock'
}

function isEmptyParagraph(node: LexicalNode): boolean {
  const candidate = node as {
    type?: string
    children?: Array<{ type?: string; text?: string }>
  }
  if (candidate.type !== 'paragraph') return false
  const children = candidate.children
  if (!Array.isArray(children) || children.length === 0) return true
  return children.every((child) => {
    if (child.type === 'linebreak') return true
    if (child.type === 'text') return !String(child.text || '').trim()
    return false
  })
}

function getPopulatedImage(node: LexicalNode): Media | null {
  const media = (node as { fields?: { media?: unknown } }).fields?.media
  return isLightboxImageResource(media) ? media : null
}

export function groupConsecutiveMediaBlocks(
  data: DefaultTypedEditorState,
): DefaultTypedEditorState {
  const children = data?.root?.children
  if (!Array.isArray(children) || children.length === 0) return data

  const next: LexicalNode[] = []
  let index = 0

  while (index < children.length) {
    const node = children[index]
    if (!node || !isMediaBlockNode(node) || !getPopulatedImage(node)) {
      next.push(node)
      index += 1
      continue
    }

    const mediaNodes: LexicalNode[] = []
    const trailingEmpty: LexicalNode[] = []
    let cursor = index

    while (cursor < children.length) {
      const current = children[cursor]
      if (!current) break

      if (isMediaBlockNode(current) && getPopulatedImage(current)) {
        mediaNodes.push(current)
        trailingEmpty.length = 0
        cursor += 1
        continue
      }

      if (isEmptyParagraph(current) && mediaNodes.length > 0) {
        trailingEmpty.push(current)
        cursor += 1
        continue
      }

      break
    }

    if (mediaNodes.length >= 2) {
      const items = mediaNodes
        .map((mediaNode) => getPopulatedImage(mediaNode))
        .filter((item): item is Media => Boolean(item))

      next.push({
        type: 'block',
        format: '',
        version: 2,
        fields: {
          id: `article-gallery-${index}`,
          blockName: '',
          blockType: 'articleGallery',
          items,
        },
      } as unknown as LexicalNode)
      next.push(...trailingEmpty)
      index = cursor
      continue
    }

    for (let emitIndex = index; emitIndex < cursor; emitIndex += 1) {
      const original = children[emitIndex]
      if (original) next.push(original)
    }
    index = cursor
  }

  return {
    ...data,
    root: {
      ...data.root,
      children: next,
    },
  }
}
