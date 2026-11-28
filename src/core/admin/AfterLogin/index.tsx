import React from 'react'
import { ArrowLeft, Globe, Lock } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import './index.scss'

export const AfterLogin: React.FC = () => {
  return (
    <div className="after-login">
      <div className="after-login__divider" />

      <div className="after-login__links">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="after-login__public-link"
        >
          <Globe size={14} />
          <span>
            {tLabel(
              `Return to public site (${siteConfig.identity.domain})`,
              `العودة إلى الموقع العام (${siteConfig.identity.domain})`,
            )}
          </span>
          <ArrowLeft size={13} className="after-login__arrow" />
        </a>
      </div>

      <div className="after-login__security">
        <Lock size={12} />
        <span>
          {tLabel(
            `Protected workspace — ${siteConfig.identity.name}`,
            `بوابة آمنة ومحمية — ${siteConfig.identity.name}`,
          )}
        </span>
      </div>
    </div>
  )
}

export default AfterLogin
