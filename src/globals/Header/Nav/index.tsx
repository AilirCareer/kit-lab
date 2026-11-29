'use client'

import React, { useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, ChevronRight, Home } from 'lucide-react'

import { CMSLink } from '@/components/Link'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'
import type { NavItem } from '../navTree'

type HeaderNavProps = {
  items: NavItem[]
  variant?: 'desktop' | 'mobile'
  onNavigate?: () => void
}

function resolveHref(item: NavItem): string | null {
  if (item.url) return item.url

  const link = item.link
  if (!link) return null

  if (link.type === 'reference' && typeof link.reference?.value === 'object' && link.reference.value.slug) {
    const slug = link.reference.value.slug
    return link.reference.relationTo !== 'pages' ? `/${link.reference.relationTo}/${slug}` : `/${slug}`
  }

  return link.url || null
}

function isItemActive(item: NavItem, pathname: string): boolean {
  const href = resolveHref(item)
  if (!href) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

function NavLabel({
  item,
  className,
  onNavigate,
  showHomeIcon = false,
}: {
  item: NavItem
  className?: string
  onNavigate?: () => void
  showHomeIcon?: boolean
}) {
  if (item.link) {
    return (
      <span onClick={onNavigate} className="inline-flex items-center gap-1.5">
        {showHomeIcon && <Home className="h-4 w-4 opacity-70" />}
        <CMSLink {...item.link} className={className} appearance="inline" />
      </span>
    )
  }

  const href = item.url || '#'
  const target = item.newTab ? '_blank' : undefined
  const rel = item.newTab ? 'noopener noreferrer' : undefined

  return (
    <Link
      href={href}
      target={target}
      rel={rel}
      className={cn('inline-flex items-center gap-1.5', className)}
      onClick={onNavigate}
    >
      {showHomeIcon && <Home className="h-4 w-4 opacity-70" />}
      <span>{item.label}</span>
    </Link>
  )
}

function DesktopSubMenuItem({
  item,
  pathname,
  onCloseParent,
}: {
  item: NavItem
  pathname: string
  onCloseParent: () => void
}) {
  const hasChildren = Boolean(item.children?.length)
  const childActive =
    isItemActive(item, pathname) ||
    Boolean(item.children?.some((sub) => isItemActive(sub, pathname)))
  const [isSubOpen, setIsSubOpen] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleMouseEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setIsSubOpen(true)
  }

  const handleMouseLeave = () => {
    timerRef.current = setTimeout(() => {
      setIsSubOpen(false)
    }, 200)
  }

  return (
    <li
      className="relative group/subitem"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="flex items-center justify-between"
        onClick={() => {
          if (hasChildren) setIsSubOpen((prev) => !prev)
        }}
      >
        <NavLabel
          item={item}
          onNavigate={() => {
            if (!hasChildren) {
              setIsSubOpen(false)
              onCloseParent()
            }
          }}
          className={cn(
            'flex-1 flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            childActive
              ? 'bg-accent font-semibold text-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground',
          )}
        />
        {hasChildren && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsSubOpen((prev) => !prev)
            }}
            className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={tLabel('Toggle submenu', 'عرض القائمة الفرعية')}
            aria-expanded={isSubOpen}
          >
            <ChevronRight
              className={cn(
                'h-4 w-4 transition-transform duration-150 rtl:rotate-180',
                isSubOpen && 'text-foreground',
              )}
            />
          </button>
        )}
      </div>

      {hasChildren && (
        <div
          className={cn(
            'absolute start-full top-0 z-50 ps-1.5 transition-all duration-150',
            isSubOpen
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-x-1 pointer-events-none group-hover/subitem:opacity-100 group-hover/subitem:translate-x-0 group-hover/subitem:pointer-events-auto',
          )}
        >
          <div className="min-w-[14rem] rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-md">
            <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {item.label}
            </div>
            <ul className="space-y-0.5">
              {item.children!.map((subChild) => {
                const subChildActive = isItemActive(subChild, pathname)
                return (
                  <li key={subChild.id}>
                    <NavLabel
                      item={subChild}
                      onNavigate={() => {
                        setIsSubOpen(false)
                        onCloseParent()
                      }}
                      className={cn(
                        'flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        subChildActive
                          ? 'bg-accent font-semibold text-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </li>
  )
}

function DesktopItem({
  item,
  pathname,
}: {
  item: NavItem
  pathname: string
}) {
  const hasChildren = Boolean(item.children?.length)
  const isHome = item.id === 'home' || resolveHref(item) === '/'
  const active =
    isItemActive(item, pathname) ||
    Boolean(item.children?.some((child) => isItemActive(child, pathname)))

  const [isOpen, setIsOpen] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleMouseEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setIsOpen(true)
  }

  const handleMouseLeave = () => {
    timerRef.current = setTimeout(() => {
      setIsOpen(false)
    }, 150)
  }

  const toggleDropdown = (e: React.MouseEvent) => {
    if (hasChildren) {
      if (!item.url || item.url === '#') {
        e.preventDefault()
      }
      setIsOpen((prev) => !prev)
    }
  }

  const linkClass = cn(
    'relative flex cursor-pointer select-none items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    active
      ? 'bg-accent text-foreground font-semibold'
      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
  )

  return (
    <div
      className="group relative flex h-full shrink-0 items-center"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div onClick={toggleDropdown} className="flex h-full items-center">
        <NavLabel item={item} className={linkClass} showHomeIcon={isHome} />
        {hasChildren && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsOpen((prev) => !prev)
            }}
            className="grid h-8 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-expanded={isOpen}
            aria-label={tLabel('Toggle submenu', 'عرض القائمة الفرعية')}
          >
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-150',
                isOpen && 'rotate-180',
              )}
            />
          </button>
        )}
      </div>

      {hasChildren && (
        <div
          className={cn(
            'absolute start-0 top-full z-50 pt-2 transition-all duration-150',
            isOpen
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-1 pointer-events-none',
          )}
        >
          <div className="min-w-[14rem] rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-md">
            <ul className="space-y-0.5">
              {item.children!.map((child) => (
                <DesktopSubMenuItem
                  key={child.id}
                  item={child}
                  pathname={pathname}
                  onCloseParent={() => setIsOpen(false)}
                />
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

function MobileSubItem({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem
  pathname: string
  onNavigate?: () => void
}) {
  const hasChildren = Boolean(item.children?.length)
  const [open, setOpen] = useState(false)
  const childActive =
    isItemActive(item, pathname) ||
    Boolean(item.children?.some((sub) => isItemActive(sub, pathname)))

  return (
    <div className="my-0.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex-1">
          <NavLabel
            item={item}
            onNavigate={hasChildren && (!item.url || item.url === '#') ? undefined : onNavigate}
            className={cn(
              'flex min-h-[44px] items-center rounded-md px-3 py-2 text-sm transition-colors',
              childActive
                ? 'bg-accent font-semibold text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          />
        </div>
        {hasChildren && (
          <button
            type="button"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? tLabel('Collapse submenu', 'إخفاء القائمة الفرعية') : tLabel('Expand submenu', 'إظهار القائمة الفرعية')}
          >
            <ChevronDown
              className={cn('h-4 w-4 transition-transform duration-150', open && 'rotate-180')}
            />
          </button>
        )}
      </div>
      {hasChildren && open && (
        <div className="ms-3 my-1 space-y-0.5 border-s border-border ps-2.5 py-0.5">
          {item.children!.map((subChild) => {
            const subActive = isItemActive(subChild, pathname)
            return (
              <NavLabel
                key={subChild.id}
                item={subChild}
                onNavigate={onNavigate}
                className={cn(
                  'flex min-h-[44px] items-center rounded-md px-2.5 py-2 text-xs font-medium transition-colors',
                  subActive
                    ? 'bg-accent font-semibold text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

function MobileItem({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem
  pathname: string
  onNavigate?: () => void
}) {
  const hasChildren = Boolean(item.children?.length)
  const isHome = item.id === 'home' || resolveHref(item) === '/'
  const [open, setOpen] = useState(false)
  const active =
    isItemActive(item, pathname) ||
    Boolean(item.children?.some((child) => isItemActive(child, pathname)))

  const linkClass = cn(
    'flex min-h-[44px] w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    active
      ? 'bg-accent font-semibold text-foreground'
      : 'text-foreground hover:bg-accent/60',
  )

  const handleTitleClick = () => {
    if (hasChildren && (!item.url || item.url === '#')) {
      setOpen((prev) => !prev)
    } else if (onNavigate) {
      onNavigate()
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-1">
        <div className="flex-1" onClick={handleTitleClick}>
          <NavLabel
            item={item}
            className={linkClass}
            showHomeIcon={isHome}
            onNavigate={hasChildren && (!item.url || item.url === '#') ? undefined : onNavigate}
          />
        </div>
        {hasChildren && (
          <button
            type="button"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-expanded={open}
            aria-label={open ? tLabel('Collapse submenu', 'إخفاء القائمة الفرعية') : tLabel('Expand submenu', 'إظهار القائمة الفرعية')}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown
              className={cn('h-4 w-4 transition-transform duration-150', open && 'rotate-180')}
            />
          </button>
        )}
      </div>

      {hasChildren && open && (
        <div className="ms-3 my-1 space-y-0.5 border-s border-border ps-3 py-1">
          {item.children!.map((child) => (
            <MobileSubItem
              key={child.id}
              item={child}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export const HeaderNav: React.FC<HeaderNavProps> = ({ items, variant = 'desktop', onNavigate }) => {
  const pathname = usePathname()

  if (variant === 'mobile') {
    return (
      <nav
        className="flex w-full flex-col gap-0.5 text-start"
        aria-label={tLabel('Primary navigation', 'القائمة الرئيسية')}
      >
        {items.map((item) => (
          <MobileItem
            key={item.id}
            item={item}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
      </nav>
    )
  }

  return (
    <nav
      className="flex h-full flex-row items-center gap-1 overflow-visible"
      aria-label={tLabel('Primary navigation', 'القائمة الرئيسية')}
    >
      {items.map((item) => (
        <DesktopItem key={item.id} item={item} pathname={pathname} />
      ))}
    </nav>
  )
}
