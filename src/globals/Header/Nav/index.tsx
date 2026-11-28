'use client'

import React, { useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, ChevronLeft, Home } from 'lucide-react'

import { CMSLink } from '@/components/Link'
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
        {showHomeIcon && <Home className="w-4 h-4 opacity-80" />}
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
      {showHomeIcon && <Home className="w-4 h-4 opacity-80" />}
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
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const handleMouseEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setIsSubOpen(true)
  }

  const handleMouseLeave = () => {
    timerRef.current = setTimeout(() => {
      setIsSubOpen(false)
    }, 250)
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
          if (hasChildren) {
            setIsSubOpen((prev) => !prev)
          }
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
            'flex-1 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all duration-150 focus-visible:outline-none',
            childActive
              ? 'bg-[#6a0000]/10 font-bold text-[#6a0000] ring-1 ring-inset ring-[#6a0000]/10 dark:bg-red-400/10 dark:text-red-300'
              : 'text-gray-700 hover:-translate-x-0.5 hover:bg-[#6a0000]/[0.06] hover:text-[#6a0000] dark:text-gray-200 dark:hover:bg-white/[0.06] dark:hover:text-red-300',
          )}
        />
        {hasChildren && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsSubOpen((prev) => !prev)
            }}
            className="p-1.5 text-gray-400 hover:text-[#6a0000] transition-colors focus-visible:outline-none"
            aria-label="عرض القائمة الفرعية"
          >
            <ChevronLeft
              className={cn(
                'w-4 h-4 transition-transform duration-200',
                isSubOpen && '-translate-x-0.5 text-[#6a0000] dark:text-red-400',
              )}
            />
          </button>
        )}
      </div>

      {hasChildren && (
        <div
          className={cn(
            'absolute right-full top-0 z-50 origin-top-right transform pr-2 -mr-1 pt-0 transition-all duration-200 ease-out',
            isSubOpen
              ? 'opacity-100 translate-x-0 scale-100 pointer-events-auto'
              : 'opacity-0 translate-x-2 scale-95 pointer-events-none group-hover/subitem:opacity-100 group-hover/subitem:translate-x-0 group-hover/subitem:scale-100 group-hover/subitem:pointer-events-auto',
          )}
        >
          <div className="min-w-[15rem] overflow-hidden rounded-2xl border border-black/[0.08] bg-white/95 p-2 text-right shadow-[0_24px_70px_rgba(25,3,5,0.24)] backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#14171e]/95">
            <div className="mb-1.5 flex items-center gap-2 px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6a0000] dark:bg-red-400" />
              {item.label}
            </div>
            <ul className="space-y-1">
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
                        'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all duration-150 focus-visible:outline-none',
                        subChildActive
                          ? 'bg-[#6a0000]/10 font-bold text-[#6a0000] ring-1 ring-inset ring-[#6a0000]/10 dark:bg-red-400/10 dark:text-red-300'
                          : 'text-gray-700 hover:-translate-x-0.5 hover:bg-[#6a0000]/[0.06] hover:text-[#6a0000] dark:text-gray-200 dark:hover:bg-white/[0.06] dark:hover:text-red-300',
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
  const timerRef = useRef<NodeJS.Timeout | null>(null)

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
    'relative flex cursor-pointer select-none items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold tracking-normal transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 lg:text-[15px]',
    active
      ? 'bg-white text-[#751317] shadow-[0_6px_18px_rgba(28,0,2,0.22)] dark:bg-white/95 dark:text-[#491013]'
      : 'text-white/90 hover:bg-white/[0.11] hover:text-white',
  )

  return (
    <div
      className="group relative flex h-full flex-shrink-0 items-center"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div onClick={toggleDropdown} className="flex items-center h-full">
        <NavLabel item={item} className={linkClass} showHomeIcon={isHome} />
        {hasChildren && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsOpen((prev) => !prev)
            }}
            className={cn(
              '-mr-2 rounded-lg p-1.5 transition-all duration-200 focus-visible:outline-none',
              active
                ? 'text-[#751317] hover:bg-black/[0.05] dark:text-[#491013]'
                : 'text-white/70 hover:bg-white/10 hover:text-white',
            )}
            aria-expanded={isOpen}
            aria-label="عرض القائمة الفرعية"
          >
            <ChevronDown
              className={cn(
                'w-3.5 h-3.5 transition-transform duration-300',
                isOpen && 'rotate-180',
              )}
            />
          </button>
        )}
      </div>

      {hasChildren && (
        <div
          className={cn(
            'absolute right-0 top-full z-50 origin-top-right transform pt-2.5 transition-all duration-200 ease-out',
            isOpen
              ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
              : 'opacity-0 translate-y-2 scale-95 pointer-events-none',
          )}
        >
          <div className="min-w-[16rem] rounded-2xl border border-black/[0.08] bg-white/95 p-2 text-right shadow-[0_24px_70px_rgba(25,3,5,0.24)] backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#14171e]/95">
            <div className="mb-1.5 flex items-center gap-2 px-2.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6a0000] dark:bg-red-400" />
              {item.label}
            </div>
            <ul className="space-y-1">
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
              'block rounded-xl px-3 py-2.5 text-sm transition-colors',
              childActive
                ? 'bg-[#6a0000]/10 font-bold text-[#6a0000] dark:text-red-300'
                : 'text-gray-700 hover:bg-white hover:text-[#6a0000] dark:text-gray-300 dark:hover:bg-white/[0.05] dark:hover:text-red-400',
            )}
          />
        </div>
        {hasChildren && (
          <button
            type="button"
            className="rounded-lg p-1.5 text-gray-500 hover:bg-muted hover:text-[#6a0000] focus-visible:outline-none dark:text-gray-400"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? 'إخفاء التصنيفات الفرعية' : 'إظهار التصنيفات الفرعية'}
          >
            <ChevronDown
              className={cn(
                'w-4 h-4 transition-transform duration-200',
                open && 'rotate-180 text-[#6a0000] dark:text-red-400',
              )}
            />
          </button>
        )}
      </div>
      {hasChildren && open && (
        <div className="mr-3 my-1 space-y-1 border-r border-[#6a0000]/20 pr-2 pl-1 py-1">
          {item.children!.map((subChild) => {
            const subActive = isItemActive(subChild, pathname)
            return (
              <NavLabel
                key={subChild.id}
                item={subChild}
                onNavigate={onNavigate}
                className={cn(
                  'block rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                  subActive
                    ? 'bg-[#6a0000]/10 font-bold text-[#6a0000] dark:text-red-300'
                    : 'text-gray-600 hover:text-[#6a0000] dark:text-gray-400 dark:hover:text-red-400',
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
  index,
}: {
  item: NavItem
  pathname: string
  onNavigate?: () => void
  index: number
}) {
  const hasChildren = Boolean(item.children?.length)
  const isHome = item.id === 'home' || resolveHref(item) === '/'
  const [open, setOpen] = useState(false)
  const active =
    isItemActive(item, pathname) ||
    Boolean(item.children?.some((child) => isItemActive(child, pathname)))

  const linkClass = cn(
    'flex w-full items-center gap-2 rounded-xl px-3 py-3 text-base font-bold transition-all focus-visible:outline-none',
    active
      ? 'bg-[#6a0000]/[0.08] text-[#6a0000] dark:bg-red-400/10 dark:text-red-300'
      : 'text-gray-800 hover:bg-muted/70 hover:text-[#6a0000] dark:text-gray-200 dark:hover:text-red-400',
  )

  const handleTitleClick = () => {
    if (hasChildren && (!item.url || item.url === '#')) {
      setOpen((prev) => !prev)
    } else if (onNavigate) {
      onNavigate()
    }
  }

  return (
    <div
      className="animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards duration-300"
      style={{ animationDelay: `${index * 30}ms` }}
    >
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
            className="rounded-xl p-2.5 text-gray-500 transition-all hover:bg-muted hover:text-[#6a0000] focus-visible:outline-none dark:text-gray-400 dark:hover:text-red-300"
            aria-expanded={open}
            aria-label={open ? 'إخفاء القائمة الفرعية' : 'إظهار القائمة الفرعية'}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown
              className={cn(
                'w-5 h-5 transition-transform duration-300',
                open && 'rotate-180 text-[#6a0000] dark:text-red-400',
              )}
            />
          </button>
        )}
      </div>

      {hasChildren && open && (
        <div className="mr-4 my-1 space-y-1 rounded-2xl border border-[#6a0000]/10 bg-[#6a0000]/[0.035] p-2 pr-3 animate-in fade-in slide-in-from-top-2 duration-200 dark:border-red-400/10 dark:bg-white/[0.03]">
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
      <nav className="flex flex-col gap-0.5 text-right w-full" aria-label="القائمة الرئيسية">
        {items.map((item, index) => (
          <MobileItem
            key={item.id}
            item={item}
            pathname={pathname}
            onNavigate={onNavigate}
            index={index}
          />
        ))}
      </nav>
    )
  }

  return (
    <nav
      className="flex h-full flex-row items-center gap-1 overflow-visible text-white"
      aria-label="القائمة الرئيسية"
    >
      {items.map((item) => (
        <DesktopItem key={item.id} item={item} pathname={pathname} />
      ))}
    </nav>
  )
}
