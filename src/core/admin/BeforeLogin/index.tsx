import React from 'react'
import { ShieldCheck } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import './index.scss'

export const BeforeLogin: React.FC = () => {
  return (
    <div className="before-login">
      <div className="before-login__header">
        <h1 className="before-login__title">{siteConfig.identity.name}</h1>
        <p className="before-login__subtitle">{siteConfig.identity.tagline}</p>
      </div>

      <div className="before-login__badge">
        <ShieldCheck size={14} className="before-login__badge-icon" />
        <span>
          {tLabel(
            'Authorized editors & administrators only',
            'منطقة مخصصة للمشرفين والمحررين المعتمدين',
          )}
        </span>
      </div>

      <div className="before-login__divider" />
    </div>
  )
}

export default BeforeLogin
