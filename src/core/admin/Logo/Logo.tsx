import clsx from 'clsx'
import React from 'react'
import { siteConfig } from '@/config/site.config'

interface Props {
  className?: string
  loading?: 'lazy' | 'eager'
  priority?: 'auto' | 'high' | 'low'
}

export const Logo: React.FC<Props> = (props) => {
  const { loading = 'lazy', priority = 'low', className } = props

  return (
    <div className="logo-wrapper flex items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={siteConfig.identity.name}
        width={180}
        height={40}
        loading={loading}
        fetchPriority={priority}
        decoding="async"
        className={clsx(
          'logo-light h-9 w-auto max-h-12 object-contain drop-shadow-xs dark:hidden',
          className,
        )}
        src={siteConfig.branding.logoLightUrl}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={siteConfig.identity.name}
        width={180}
        height={40}
        loading={loading}
        fetchPriority={priority}
        decoding="async"
        className={clsx(
          'logo-dark hidden dark:block h-9 w-auto max-h-12 object-contain drop-shadow-xs',
          className,
        )}
        src={siteConfig.branding.logoDarkUrl}
      />
    </div>
  )
}

export default Logo
