import clsx from 'clsx'
import React from 'react'
import { siteConfig } from '@/config/site.config'

interface Props {
  className?: string
  loading?: 'lazy' | 'eager'
  priority?: 'auto' | 'high' | 'low'
}

export const Icon: React.FC<Props> = (props) => {
  const { loading = 'lazy', priority = 'low', className } = props

  return (
    /* eslint-disable @next/next/no-img-element */
    <img
      alt={siteConfig.identity.shortName}
      width={40}
      height={40}
      loading={loading}
      fetchPriority={priority}
      decoding="async"
      className={clsx('h-8 w-8 object-contain drop-shadow-xs', className)}
      src={siteConfig.branding.iconUrl}
    />
  )
}

export default Icon
