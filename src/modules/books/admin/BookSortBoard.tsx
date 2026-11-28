'use client'

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronDown, ChevronUp, GripVertical, Pencil } from 'lucide-react'
import { formatAdminURL } from 'payload/shared'
import { useConfig } from '@payloadcms/ui'
import React, { useEffect, useMemo, useRef, useState } from 'react'

import type { Book, LibraryCategory, Media } from '@/payload-types'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'

import './BookSortBoard.scss'

type Mode = 'picker' | 'sort'
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
type CategoryId = 'all' | number

type Props = {
  canCreate: boolean
  collectionSlug: string
  mode: Mode
  onPick?: (book: Book) => void
}

type BooksResponse = {
  docs?: Book[]
  hasNextPage?: boolean
}

type CategoriesResponse = {
  docs?: LibraryCategory[]
}

const reorderVisible = (books: Book[], visibleIds: number[]): Book[] => {
  const visible = visibleIds
    .map((id) => books.find((book) => book.id === id))
    .filter((book): book is Book => Boolean(book))
  const slots = visible
    .map((book) => book.displayOrder)
    .filter((value): value is number => typeof value === 'number')
    .sort((a, b) => a - b)

  let cursor = slots.length > 0 ? slots[slots.length - 1] : 0
  while (slots.length < visible.length) {
    cursor += 1
    slots.push(cursor)
  }

  const nextOrder = new Map(visible.map((book, index) => [book.id, slots[index]]))
  return books
    .map((book) => {
      const displayOrder = nextOrder.get(book.id)
      return displayOrder == null ? book : { ...book, displayOrder }
    })
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || b.id - a.id)
}

const coverUrl = (book: Book): string | null => {
  const cover = book.coverImage
  if (!cover || typeof cover !== 'object') return null
  const media = cover as Media
  if (!media.url) return null
  return getMediaUrl(media.url, media.updatedAt)
}

const categoryLabel = (book: Book): string => {
  const categories = book.libraryCategories
  if (!Array.isArray(categories)) return ''
  return categories
    .map((category) => (typeof category === 'object' && category ? category.title : ''))
    .filter(Boolean)
    .join(' · ')
}

const inCategory = (book: Book, categoryId: CategoryId): boolean => {
  if (categoryId === 'all') return true
  if (!Array.isArray(book.libraryCategories)) return false
  return book.libraryCategories.some((category) => {
    const id = typeof category === 'object' && category ? category.id : category
    return String(id) === String(categoryId)
  })
}

const fetchAllBooks = async (signal: AbortSignal): Promise<Book[]> => {
  const docs: Book[] = []
  let page = 1
  let hasNextPage = true

  while (hasNextPage && page < 30) {
    const params = new URLSearchParams({
      depth: '1',
      limit: '100',
      page: String(page),
      sort: 'displayOrder',
    })
    const response = await fetch(`/api/books?${params.toString()}`, {
      credentials: 'include',
      signal,
    })
    if (!response.ok) throw new Error('Failed to load books')
    const data = (await response.json()) as BooksResponse
    docs.push(...(data.docs || []))
    hasNextPage = Boolean(data.hasNextPage)
    page += 1
  }

  return docs
}

export const BookSortBoard: React.FC<Props> = ({ canCreate, collectionSlug, mode, onPick }) => {
  const {
    config: { routes },
  } = useConfig()
  const [books, setBooks] = useState<Book[]>([])
  const [categories, setCategories] = useState<LibraryCategory[]>([])
  const [categoryId, setCategoryId] = useState<CategoryId>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [activeId, setActiveId] = useState<number | null>(null)
  const [isPhone, setIsPhone] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const apply = () => setIsPhone(media.matches)
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [])

  useEffect(() => {
    if (status !== 'saved') return
    const timer = window.setTimeout(() => setStatus('idle'), 2200)
    return () => window.clearTimeout(timer)
  }, [status])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    Promise.all([
      fetchAllBooks(controller.signal),
      fetch('/api/libraryCategories?limit=50&depth=0&sort=id', {
        credentials: 'include',
        signal: controller.signal,
      }).then((response) => (response.ok ? response.json() : { docs: [] })),
    ])
      .then(([nextBooks, nextCategories]) => {
        setBooks(nextBooks)
        setCategories(((nextCategories as CategoriesResponse).docs || []).filter((item) => item?.title))
        setLoading(false)
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        console.error(cause)
        setError('تعذر تحميل الكتب')
        setLoading(false)
      })

    return () => controller.abort()
  }, [])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: isPhone ? 6 : 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return books.filter((book) => {
      if (!inCategory(book, categoryId)) return false
      if (!query) return true
      return (book.title || '').toLowerCase().includes(query)
    })
  }, [books, categoryId, search])

  const sortingLocked = mode !== 'sort' || Boolean(search.trim()) || status === 'saving'
  const createHref = formatAdminURL({
    adminRoute: routes.admin,
    path: `/collections/${collectionSlug}/create`,
  })

  const editHref = (id: number) =>
    formatAdminURL({
      adminRoute: routes.admin,
      path: `/collections/${collectionSlug}/${id}`,
    })

  const commit = async (visibleIds: number[]) => {
    if (savingRef.current || mode !== 'sort') return
    savingRef.current = true
    const previous = books
    setBooks(reorderVisible(books, visibleIds))
    setStatus('saving')

    try {
      const response = await fetch('/api/books/reorder', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: visibleIds }),
      })
      if (!response.ok) throw new Error('Failed to save order')
      const data = (await response.json()) as { orders?: Array<{ id: number; displayOrder: number }> }
      if (Array.isArray(data.orders)) {
        const saved = new Map(data.orders.map((item) => [item.id, item.displayOrder]))
        setBooks((current) =>
          current
            .map((book) => {
              const displayOrder = saved.get(book.id)
              return displayOrder == null ? book : { ...book, displayOrder }
            })
            .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || b.id - a.id),
        )
      }
      setStatus('saved')
    } catch (cause) {
      console.error(cause)
      setBooks(previous)
      setStatus('error')
    } finally {
      savingRef.current = false
    }
  }

  const onDragEnd = (event: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = event
    if (!over || active.id === over.id || sortingLocked) return
    const ids = visible.map((book) => book.id)
    const oldIndex = ids.indexOf(Number(active.id))
    const newIndex = ids.indexOf(Number(over.id))
    if (oldIndex < 0 || newIndex < 0) return
    void commit(arrayMove(ids, oldIndex, newIndex))
  }

  const moveBy = (index: number, delta: number) => {
    const next = index + delta
    if (sortingLocked || next < 0 || next >= visible.length) return
    void commit(arrayMove(visible.map((book) => book.id), index, next))
  }

  const activeBook = visible.find((book) => book.id === activeId) || null

  return (
    <section className="book-sort" lang="ar">
      <div className="book-sort__toolbar">
        <div className="book-sort__header">
          <div>
            <h1 className="book-sort__title">{mode === 'picker' ? 'اختر كتاباً' : 'ترتيب العرض'}</h1>
            <p className="book-sort__lede">
              {mode === 'picker'
                ? 'اضغط الغلاف لاختيار الكتاب.'
                : isPhone
                  ? 'اسحب من المقبض، أو استخدم السهمين لنقل الكتاب خطوة.'
                  : 'اسحب الغلاف إلى موضعه. الترتيب نفسه يظهر في المكتبة والصفحة الرئيسية.'}
            </p>
          </div>
          <div className="book-sort__actions">
            <StatusLabel status={status} />
            {canCreate ? (
              <a className="book-sort__create" href={createHref}>
                كتاب جديد
              </a>
            ) : null}
          </div>
        </div>

        <div className="book-sort__tabs" role="tablist" aria-label="تصنيفات المكتبة">
          <button
            type="button"
            className={`book-sort__tab${categoryId === 'all' ? ' is-active' : ''}`}
            onClick={() => setCategoryId('all')}
          >
            الكل
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`book-sort__tab${categoryId === category.id ? ' is-active' : ''}`}
              onClick={() => setCategoryId(category.id)}
            >
              {category.title}
            </button>
          ))}
        </div>

        <input
          className="book-sort__search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="بحث بعنوان الكتاب"
          aria-label="بحث بعنوان الكتاب"
        />
        {search.trim() && mode === 'sort' ? (
          <p className="book-sort__note">امسح البحث لتتمكن من تغيير الترتيب.</p>
        ) : null}
      </div>

      {loading ? <p className="book-sort__empty">جاري تحميل الكتب…</p> : null}
      {error ? <p className="book-sort__empty">{error}</p> : null}
      {!loading && !error && visible.length === 0 ? (
        <p className="book-sort__empty">لا توجد كتب في هذا العرض.</p>
      ) : null}

      {!loading && !error && visible.length > 0 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={isPhone ? [restrictToVerticalAxis] : undefined}
          onDragStart={(event: DragStartEvent) => setActiveId(Number(event.active.id))}
          onDragCancel={() => setActiveId(null)}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={visible.map((book) => book.id)}
            strategy={isPhone ? verticalListSortingStrategy : rectSortingStrategy}
          >
            <ul className="book-sort__grid">
              {visible.map((book, index) => (
                <SortableBookCard
                  key={book.id}
                  book={book}
                  disabled={sortingLocked}
                  editHref={editHref(book.id)}
                  index={index}
                  isPhone={isPhone}
                  mode={mode}
                  onMove={(delta) => moveBy(index, delta)}
                  onPick={onPick}
                  total={visible.length}
                />
              ))}
            </ul>
          </SortableContext>
          <DragOverlay>
            {activeBook ? <BookFace book={activeBook} index={visible.indexOf(activeBook)} overlay /> : null}
          </DragOverlay>
        </DndContext>
      ) : null}
    </section>
  )
}

const StatusLabel: React.FC<{ status: SaveStatus }> = ({ status }) => {
  if (status === 'idle') return null
  const label =
    status === 'saving' ? 'جاري الحفظ…' : status === 'saved' ? 'تم حفظ الترتيب' : 'تعذر حفظ الترتيب'
  return <span className={`book-sort__status is-${status}`}>{label}</span>
}

const BookFace: React.FC<{ book: Book; index: number; overlay?: boolean }> = ({
  book,
  index,
  overlay = false,
}) => {
  const image = coverUrl(book)
  return (
    <div className={`book-sort__card${overlay ? ' is-overlay' : ''}`}>
      <div className="book-sort__cover">
        <span className="book-sort__badge">{index + 1}</span>
        {image ? <img src={image} alt="" /> : <span className="book-sort__fallback">{book.title}</span>}
      </div>
      <p className="book-sort__name">{book.title}</p>
    </div>
  )
}

const SortableBookCard: React.FC<{
  book: Book
  disabled: boolean
  editHref: string
  index: number
  isPhone: boolean
  mode: Mode
  onMove: (delta: number) => void
  onPick?: (book: Book) => void
  total: number
}> = ({ book, disabled, editHref, index, isPhone, mode, onMove, onPick, total }) => {
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: book.id, disabled: disabled || mode === 'picker' })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }
  const image = coverUrl(book)
  const dragBindings = isPhone ? {} : { ...attributes, ...listeners }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`book-sort__card${isDragging ? ' is-dragging' : ''}`}
      {...dragBindings}
    >
      {isPhone && mode === 'sort' ? (
        <>
          <button
            type="button"
            className="book-sort__handle"
            aria-label={`سحب ${book.title}`}
            ref={setActivatorNodeRef}
            disabled={disabled}
            {...attributes}
            {...listeners}
          >
            <GripVertical size={18} aria-hidden />
          </button>
          <div className="book-sort__moves">
            <button
              type="button"
              className="book-sort__step"
              aria-label={`تقديم ${book.title}`}
              disabled={disabled || index === 0}
              onClick={() => onMove(-1)}
            >
              <ChevronUp size={16} aria-hidden />
            </button>
            <button
              type="button"
              className="book-sort__step"
              aria-label={`تأخير ${book.title}`}
              disabled={disabled || index === total - 1}
              onClick={() => onMove(1)}
            >
              <ChevronDown size={16} aria-hidden />
            </button>
          </div>
        </>
      ) : null}

      <div
        className="book-sort__cover"
        onClick={mode === 'picker' ? () => onPick?.(book) : undefined}
        role={mode === 'picker' ? 'button' : undefined}
      >
        <span className="book-sort__badge">{index + 1}</span>
        {image ? <img src={image} alt="" /> : <span className="book-sort__fallback">{book.title}</span>}
      </div>

      <div className="book-sort__body">
        <p className="book-sort__name">{book.title}</p>
        <div className="book-sort__meta">
          <span className="book-sort__cats">{categoryLabel(book)}</span>
          {mode === 'sort' ? (
            <a
              className="book-sort__edit"
              href={editHref}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <Pencil size={14} aria-hidden />
              تحرير
            </a>
          ) : null}
        </div>
      </div>
    </li>
  )
}
