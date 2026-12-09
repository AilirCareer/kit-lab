'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FieldLabel, useField, useFormFields } from '@payloadcms/ui'
import type { RelationshipFieldClientComponent } from 'payload'

import { loadCategories, relationToId, type CategoryDoc } from '@/core/admin/adminLookups'

import './index.scss'

type TreeNode = CategoryDoc & {
  parentId: number | null
  children: TreeNode[]
}

type FieldCustom = {
  childrenOfSibling?: boolean
}

function toIdList(value: unknown): number[] {
  if (value == null || value === '') return []
  if (Array.isArray(value)) {
    return value.map(relationToId).filter((id): id is number => id != null)
  }
  const id = relationToId(value)
  return id == null ? [] : [id]
}

function getParentId(doc: CategoryDoc): number | null {
  return relationToId(doc.parent)
}

function pathLabel(doc: CategoryDoc, byId: Map<number, CategoryDoc>): string {
  const crumbs = doc.breadcrumbs?.map((item) => item.label).filter(Boolean) as string[] | undefined
  if (crumbs?.length) return crumbs.join(' › ')

  const parts: string[] = [doc.title]
  let parentId = getParentId(doc)
  const seen = new Set<number>([doc.id])
  while (parentId != null && !seen.has(parentId)) {
    seen.add(parentId)
    const parent = byId.get(parentId)
    if (!parent) break
    parts.unshift(parent.title)
    parentId = getParentId(parent)
  }
  return parts.join(' › ')
}

function buildTree(docs: CategoryDoc[]): { roots: TreeNode[]; byId: Map<number, TreeNode> } {
  const byId = new Map<number, TreeNode>()
  for (const doc of docs) {
    byId.set(doc.id, { ...doc, parentId: getParentId(doc), children: [] })
  }
  const roots: TreeNode[] = []
  for (const node of byId.values()) {
    if (node.parentId != null && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.title.localeCompare(b.title, 'ar'))
    nodes.forEach((node) => sortNodes(node.children))
  }
  sortNodes(roots)
  return { roots, byId }
}

function siblingPath(path: string, fieldName: string): string {
  const parts = path.split('.')
  parts[parts.length - 1] = fieldName
  return parts.join('.')
}

function ancestorIds(id: number, byId: Map<number, TreeNode>): number[] {
  const ids: number[] = []
  let parentId = byId.get(id)?.parentId ?? null
  const seen = new Set<number>()
  while (parentId != null && !seen.has(parentId)) {
    seen.add(parentId)
    ids.push(parentId)
    parentId = byId.get(parentId)?.parentId ?? null
  }
  return ids
}

export const CategoryTreeField: RelationshipFieldClientComponent = (props) => {
  const { field, path, readOnly } = props
  const hasMany = Boolean(field.hasMany)
  const custom = (field.admin?.custom || {}) as FieldCustom
  const { value, setValue, showError, errorMessage } = useField({ path })

  const siblingCategory = useFormFields(([fields]) => {
    if (!custom.childrenOfSibling) return null
    return fields?.[siblingPath(path, 'category')]?.value
  })

  const siblingCategoryId = relationToId(siblingCategory)

  const [docs, setDocs] = useState<CategoryDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const [reloadKey, setReloadKey] = useState(0)
  const previousQueryRef = useRef('')
  const previousSiblingRef = useRef<number | null | undefined>(undefined)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    loadCategories(reloadKey > 0)
      .then((result) => {
        if (!mounted) return
        setDocs(result)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (!mounted) return
        if (error instanceof DOMException && error.name === 'AbortError') return
        setLoadError('تعذر تحميل التصنيفات')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [reloadKey])

  const { roots, byId } = useMemo(() => buildTree(docs), [docs])
  const selectedIds = useMemo(() => toIdList(value), [value])
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const siblingNode = siblingCategoryId != null ? byId.get(siblingCategoryId) : undefined
  const restrictToChildren = Boolean(custom.childrenOfSibling)
  const scopedRoots = useMemo(
    () =>
      custom.childrenOfSibling
        ? (siblingNode?.children || []).map((node) => ({ ...node, children: [] as TreeNode[] }))
        : roots,
    [custom.childrenOfSibling, roots, siblingNode],
  )

  const normalizedQuery = query.trim().toLowerCase()

  const matchesQuery = useCallback(
    (node: TreeNode) => {
      if (!normalizedQuery) return true
      const haystack = `${node.title} ${node.slug || ''} ${pathLabel(node, byId)}`.toLowerCase()
      return haystack.includes(normalizedQuery)
    },
    [normalizedQuery, byId],
  )

  const filteredRoots = useMemo(() => {
    if (!normalizedQuery) return scopedRoots

    const filterTree = (nodes: TreeNode[]): TreeNode[] =>
      nodes
        .map((node) => {
          const children = filterTree(node.children)
          if (matchesQuery(node) || children.length > 0) {
            return { ...node, children }
          }
          return null
        })
        .filter(Boolean) as TreeNode[]

    return filterTree(scopedRoots)
  }, [scopedRoots, normalizedQuery, matchesQuery])

  useEffect(() => {
    const queryCleared = Boolean(previousQueryRef.current) && !normalizedQuery
    previousQueryRef.current = normalizedQuery

    setExpanded((current) => {
      const next = new Set(normalizedQuery || queryCleared ? [] : current)

      const expandMatching = (nodes: TreeNode[]) => {
        for (const node of nodes) {
          if (node.children.length === 0) continue
          if (normalizedQuery) next.add(node.id)
          expandMatching(node.children)
        }
      }
      expandMatching(filteredRoots)

      for (const id of selectedIds) {
        for (const ancestor of ancestorIds(id, byId)) next.add(ancestor)
      }

      return next
    })
  }, [filteredRoots, normalizedQuery, selectedIds, byId])

  const persist = useCallback(
    (ids: number[]) => {
      const unique = ids.filter((id, index) => ids.indexOf(id) === index)
      if (hasMany) {
        setValue(
          unique.map((id) => {
            const doc = byId.get(id)
            return doc ? { id: doc.id, title: doc.title } : id
          }),
        )
        return
      }
      const id = unique[0]
      if (id == null) {
        setValue(null)
        return
      }
      const doc = byId.get(id)
      setValue(doc ? { id: doc.id, title: doc.title } : id)
    },
    [byId, hasMany, setValue],
  )

  useEffect(() => {
    if (!custom.childrenOfSibling || loading) return

    const previous = previousSiblingRef.current
    previousSiblingRef.current = siblingCategoryId

    if (previous === undefined || previous === siblingCategoryId) return

    persist([])
    setExpanded(new Set())
    setQuery('')
  }, [custom.childrenOfSibling, loading, persist, siblingCategoryId])

  const toggleSelect = (id: number) => {
    if (readOnly) return
    if (hasMany) {
      if (selectedSet.has(id)) persist(selectedIds.filter((item) => item !== id))
      else persist([...selectedIds, id])
      return
    }
    persist(selectedSet.has(id) ? [] : [id])
  }

  const moveSelected = (id: number, direction: -1 | 1) => {
    const index = selectedIds.indexOf(id)
    const nextIndex = index + direction
    if (index < 0 || nextIndex < 0 || nextIndex >= selectedIds.length) return
    const next = [...selectedIds]
    const [item] = next.splice(index, 1)
    next.splice(nextIndex, 0, item)
    persist(next)
  }

  const toggleExpanded = (id: number, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const renderNode = (node: TreeNode, depth: number): React.ReactNode => {
    const isSelected = selectedSet.has(node.id)
    const isOpen = expanded.has(node.id)
    const childCount = node.children.length

    return (
      <li
        key={node.id}
        className="category-tree-field__node"
        role="treeitem"
        aria-level={depth + 1}
        aria-selected={isSelected}
        aria-expanded={childCount > 0 ? isOpen : undefined}
      >
        <div
          className={[
            'category-tree-field__row',
            isSelected && 'category-tree-field__row--selected',
            depth === 0 && 'category-tree-field__row--root',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ paddingInlineStart: `${8 + depth * 18}px` }}
        >
          {childCount > 0 ? (
            <button
              type="button"
              className="category-tree-field__chevron"
              aria-label={isOpen ? `طي ${node.title}` : `توسيع ${node.title}`}
              onClick={(event) => toggleExpanded(node.id, event)}
            >
              {isOpen ? '▾' : '◂'}
            </button>
          ) : (
            <span className="category-tree-field__chevron category-tree-field__chevron--empty" />
          )}

          <button
            type="button"
            className="category-tree-field__select"
            disabled={Boolean(readOnly)}
            onClick={() => toggleSelect(node.id)}
          >
            <span className={hasMany ? 'category-tree-field__box' : 'category-tree-field__radio'}>
              {isSelected && hasMany ? '✓' : ''}
            </span>
            <span className="category-tree-field__title">{node.title}</span>
            {depth === 0 && !restrictToChildren && (
              <span className="category-tree-field__badge">رئيسي</span>
            )}
            {childCount > 0 && <span className="category-tree-field__count">{childCount}</span>}
          </button>
        </div>
        {childCount > 0 && isOpen && (
          <ul className="category-tree-field__children" role="group">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    )
  }

  const selectedDocs = selectedIds.map((id) => byId.get(id)).filter(Boolean) as TreeNode[]

  return (
    <div
      className={['field-type', 'category-tree-field', showError && 'error']
        .filter(Boolean)
        .join(' ')}
    >
      <FieldLabel label={field.label} path={path} required={field.required} />

      <div className="category-tree-field__panel">
        {selectedDocs.length > 0 && (
          <div className="category-tree-field__selected">
            {selectedDocs.map((doc, index) => (
              <div key={doc.id} className="category-tree-field__chip">
                {hasMany && <span className="category-tree-field__chip-index">{index + 1}</span>}
                <span className="category-tree-field__chip-label">{pathLabel(doc, byId)}</span>
                {hasMany && (
                  <span className="category-tree-field__chip-actions">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveSelected(doc.id, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={index === selectedDocs.length - 1}
                      onClick={() => moveSelected(doc.id, 1)}
                    >
                      ↓
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  className="category-tree-field__chip-remove"
                  aria-label={`إزالة ${doc.title}`}
                  disabled={Boolean(readOnly)}
                  onClick={() => persist(selectedIds.filter((id) => id !== doc.id))}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="category-tree-field__toolbar">
          <button
            type="button"
            className="category-tree-field__sheet-close"
            onClick={() => {
              const active = document.activeElement
              if (active instanceof HTMLElement) active.blur()
            }}
          >
            تم
          </button>
          <input
            className="category-tree-field__search"
            type="search"
            value={query}
            placeholder="ابحث عن تصنيف بالاسم..."
            aria-label="البحث في التصنيفات"
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            type="button"
            className="category-tree-field__refresh"
            onClick={() => setReloadKey((current) => current + 1)}
            disabled={loading}
            aria-label="تحديث قائمة التصنيفات"
            title="تحديث قائمة التصنيفات"
          >
            <span className={loading ? 'is-loading' : ''} aria-hidden>
              ↻
            </span>
          </button>
        </div>

        {custom.childrenOfSibling && siblingNode && (
          <p className="category-tree-field__hint">
            تظهر فقط التصنيفات التابعة مباشرةً لـ «{siblingNode.title}» لضمان صحة القائمة.
          </p>
        )}
        {custom.childrenOfSibling && !siblingNode && (
          <p className="category-tree-field__hint">
            اختر التصنيف الرئيسي أولاً لعرض أطفاله هنا مباشرة.
          </p>
        )}

        <div className="category-tree-field__tree">
          {loading && <div className="category-tree-field__empty">جاري تحميل التصنيفات...</div>}
          {loadError && <div className="category-tree-field__empty">{loadError}</div>}
          {!loading && !loadError && filteredRoots.length === 0 && (
            <div className="category-tree-field__empty">
              {custom.childrenOfSibling && siblingNode && !normalizedQuery
                ? 'لا توجد تصنيفات فرعية مباشرة لهذا التصنيف.'
                : 'لا توجد تصنيفات مطابقة.'}
            </div>
          )}
          {!loading && !loadError && filteredRoots.length > 0 && (
            <ul className="category-tree-field__list" role="tree" aria-label="شجرة التصنيفات">
              {filteredRoots.map((node) => renderNode(node, 0))}
            </ul>
          )}
        </div>
      </div>

      {showError && errorMessage && <div className="field-error">{String(errorMessage)}</div>}
      {typeof field.admin?.description === 'string' && (
        <div className="field-description">{field.admin.description}</div>
      )}
    </div>
  )
}

export default CategoryTreeField
