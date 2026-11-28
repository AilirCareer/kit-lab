import React from 'react'

import { siteConfig } from '@/config/site.config'
import { SearchProvider } from '@/components/Search/SearchProvider'
import { AudioProvider } from '@/modules/audio/provider'
import { HeaderThemeProvider } from './HeaderTheme'
import { ThemeProvider } from './Theme'

export const Providers: React.FC<{
  children: React.ReactNode
}> = ({ children }) => {
  const content = <SearchProvider>{children}</SearchProvider>

  return (
    <ThemeProvider>
      <HeaderThemeProvider>
        {siteConfig.features.modules.audio ? <AudioProvider>{content}</AudioProvider> : content}
      </HeaderThemeProvider>
    </ThemeProvider>
  )
}
