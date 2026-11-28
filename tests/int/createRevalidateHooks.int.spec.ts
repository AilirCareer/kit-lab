import { beforeEach, describe, expect, it, vi } from 'vitest'

const { revalidatePathMock, revalidateTagMock } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
  revalidateTagMock: vi.fn(),
}))

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
  revalidateTag: revalidateTagMock,
}))

import { createRevalidateHooks } from '@/core/hooks/createRevalidateHooks'

const mockReq = (disableRevalidate = false) =>
  ({
    payload: { logger: { info: vi.fn() } },
    context: { disableRevalidate },
  }) as any

describe('createRevalidateHooks', () => {
  beforeEach(() => {
    revalidatePathMock.mockReset()
    revalidateTagMock.mockReset()
  })

  it('revalidates item path, listPath, and sitemapTag when published', async () => {
    const hooks = createRevalidateHooks({
      pathPrefix: '/books',
      sitemapTag: 'books-sitemap',
    })

    await hooks.afterChange[0]({
      doc: { id: 1, slug: 'my-book', _status: 'published' },
      previousDoc: { id: 1, slug: 'my-book', _status: 'draft' },
      req: mockReq(false),
    } as any)

    expect(revalidatePathMock).toHaveBeenCalledWith('/books/my-book')
    expect(revalidatePathMock).toHaveBeenCalledWith('/books')
    expect(revalidateTagMock).toHaveBeenCalledWith('books-sitemap', 'max')
  })

  it('respects context.disableRevalidate guard', async () => {
    const hooks = createRevalidateHooks({
      pathPrefix: '/videos',
      sitemapTag: 'videos-sitemap',
      alwaysPublished: true,
    })

    await hooks.afterChange[0]({
      doc: { id: 2, slug: 'clip' },
      previousDoc: {},
      req: mockReq(true),
    } as any)

    expect(revalidatePathMock).not.toHaveBeenCalled()
    expect(revalidateTagMock).not.toHaveBeenCalled()
  })

  it('revalidates old path on unpublish and afterDelete', async () => {
    const hooks = createRevalidateHooks({
      pathPrefix: '/posts',
      sitemapTag: 'posts-sitemap',
    })

    await hooks.afterChange[0]({
      doc: { id: 3, slug: 'old-slug', _status: 'draft' },
      previousDoc: { id: 3, slug: 'old-slug', _status: 'published' },
      req: mockReq(false),
    } as any)

    expect(revalidatePathMock).toHaveBeenCalledWith('/posts/old-slug')

    revalidatePathMock.mockReset()
    await hooks.afterDelete[0]({
      doc: { id: 3, slug: 'old-slug' },
      req: mockReq(false),
    } as any)

    expect(revalidatePathMock).toHaveBeenCalledWith('/posts/old-slug')
    expect(revalidatePathMock).toHaveBeenCalledWith('/posts')
  })
})
