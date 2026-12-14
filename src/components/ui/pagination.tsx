import type { ButtonProps } from '@/components/ui/button'

import { buttonVariants } from '@/components/ui/button'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

const Pagination = ({ className, ...props }: React.ComponentProps<'nav'>) => (
  <nav
    aria-label={tLabel('Pagination', 'التنقل بين الصفحات')}
    className={cn('mx-auto flex w-full justify-center', className)}
    role="navigation"
    {...props}
  />
)

const PaginationContent: React.FC<
  { ref?: React.Ref<HTMLUListElement> } & React.HTMLAttributes<HTMLUListElement>
> = ({ className, ref, ...props }) => (
  <ul className={cn('flex flex-row flex-wrap items-center gap-1', className)} ref={ref} {...props} />
)

const PaginationItem: React.FC<
  { ref?: React.Ref<HTMLLIElement> } & React.HTMLAttributes<HTMLLIElement>
> = ({ className, ref, ...props }) => <li className={cn('', className)} ref={ref} {...props} />

type PaginationLinkProps = {
  href?: string
  isActive?: boolean
  disabled?: boolean
} & Pick<ButtonProps, 'size'> &
  Omit<React.ComponentProps<'button'>, 'href'>

const PaginationLink = ({
  className,
  disabled,
  href,
  isActive,
  size = 'icon',
  ...props
}: PaginationLinkProps) => {
  const classes = cn(
    buttonVariants({
      size,
      variant: isActive ? 'default' : 'ghost',
    }),
    'min-h-[40px] rounded-xl font-semibold tabular-nums transition-all',
    size === 'icon' && 'h-10 w-10',
    isActive && 'shadow-sm pointer-events-none',
    disabled && 'pointer-events-none opacity-40',
    className,
  )

  if (href && !disabled) {
    return (
      <Link
        aria-current={isActive ? 'page' : undefined}
        aria-label={props['aria-label']}
        className={classes}
        href={href}
        title={props.title}
      >
        {props.children}
      </Link>
    )
  }

  return (
    <button
      type="button"
      aria-current={isActive ? 'page' : undefined}
      className={classes}
      disabled={disabled}
      {...props}
    />
  )
}

const PaginationFirst = ({
  className,
  isEnglish,
  ...props
}: { isEnglish?: boolean } & React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label={isEnglish ? 'First page' : tLabel('First page', 'الصفحة الأولى')}
    className={cn('h-10 w-10 px-0', className)}
    size="icon"
    title={isEnglish ? 'First page' : tLabel('First page', 'الصفحة الأولى')}
    {...props}
  >
    <ChevronsLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
  </PaginationLink>
)

const PaginationLast = ({
  className,
  isEnglish,
  ...props
}: { isEnglish?: boolean } & React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label={isEnglish ? 'Last page' : tLabel('Last page', 'الصفحة الأخيرة')}
    className={cn('h-10 w-10 px-0', className)}
    size="icon"
    title={isEnglish ? 'Last page' : tLabel('Last page', 'الصفحة الأخيرة')}
    {...props}
  >
    <ChevronsRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
  </PaginationLink>
)

const PaginationPrevious = ({
  className,
  isEnglish,
  ...props
}: { isEnglish?: boolean } & React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label={isEnglish ? 'Previous page' : tLabel('Previous page', 'الصفحة السابقة')}
    className={cn('gap-1.5 px-3', className)}
    size="default"
    {...props}
  >
    <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
    <span>{isEnglish ? 'Previous' : tLabel('Previous', 'السابق')}</span>
  </PaginationLink>
)

const PaginationNext = ({
  className,
  isEnglish,
  ...props
}: { isEnglish?: boolean } & React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label={isEnglish ? 'Next page' : tLabel('Next page', 'الصفحة التالية')}
    className={cn('gap-1.5 px-3', className)}
    size="default"
    {...props}
  >
    <span>{isEnglish ? 'Next' : tLabel('Next', 'التالي')}</span>
    <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
  </PaginationLink>
)

const PaginationEllipsis = ({ className, ...props }: React.ComponentProps<'span'>) => (
  <span
    aria-hidden
    className={cn('flex h-10 w-8 items-center justify-center text-muted-foreground', className)}
    {...props}
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">More pages</span>
  </span>
)

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
