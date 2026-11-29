import React from 'react'
import { AlertTriangle, Compass, Layers } from 'lucide-react'
import { cn } from '@/core/utilities/ui'

interface BrandEmblemProps {
  variant?: 'not-found' | 'server-error' | 'generic'
  className?: string
}

/**
 * Minimal neutral geometric mark for error and fallback views.
 */
export const BrandEmblem: React.FC<BrandEmblemProps> = ({
  variant = 'not-found',
  className,
}) => {
  const Icon =
    variant === 'server-error' ? AlertTriangle : variant === 'generic' ? Layers : Compass

  return (
    <div
      className={cn(
        'mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-muted text-foreground select-none',
        className,
      )}
      aria-hidden="true"
    >
      <Icon className="h-7 w-7 stroke-[1.75]" />
    </div>
  )
}
