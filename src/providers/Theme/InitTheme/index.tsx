'use client'

import React, { useSyncExternalStore } from 'react'

import { defaultTheme, themeLocalStorageKey } from '../ThemeSelector/types'

const emptySubscribe = () => () => undefined

/**
 * Early theme bootstrap to prevent FOUC.
 * Render the inline script only during SSR + hydration, then drop it on
 * subsequent client renders so React 19 / Next 16 do not warn about
 * client-rendered <script> tags.
 */
export const InitTheme: React.FC = () => {
  const shouldRenderScript = useSyncExternalStore(
    emptySubscribe,
    () => false,
    () => true,
  )

  if (!shouldRenderScript) return null

  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
  (function () {
    function getImplicitPreference() {
      var mediaQuery = '(prefers-color-scheme: dark)'
      var mql = window.matchMedia(mediaQuery)
      var hasImplicitPreference = typeof mql.matches === 'boolean'

      if (hasImplicitPreference) {
        return mql.matches ? 'dark' : 'light'
      }

      return null
    }

    function themeIsValid(theme) {
      return theme === 'light' || theme === 'dark'
    }

    var themeToSet = '${defaultTheme}'
    var preference = window.localStorage.getItem('${themeLocalStorageKey}')

    if (themeIsValid(preference)) {
      themeToSet = preference
    } else {
      var implicitPreference = getImplicitPreference()

      if (implicitPreference) {
        themeToSet = implicitPreference
      }
    }

    document.documentElement.setAttribute('data-theme', themeToSet)
  })();
  `,
      }}
      id="theme-script"
    />
  )
}
