import React from 'react'

export type SocialPlatform =
  | 'telegram'
  | 'instagram'
  | 'soundcloud'
  | 'youtube'
  | 'twitter'
  | 'facebook'
  | 'whatsapp'
  | 'tiktok'
  | 'linkedin'

export type SocialLinkItem = {
  id?: string | null
  platform: SocialPlatform | string
  url: string
}

// Custom sleek SVGs for all supported social media platforms
export function TelegramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
    </svg>
  )
}

export function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  )
}

export function SoundCloudIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M11.56 8.87V17h8.86c1.98 0 3.58-1.6 3.58-3.58 0-1.89-1.46-3.44-3.32-3.56-.47-2.73-2.84-4.83-5.68-4.83-1.46 0-2.8.56-3.8 1.48-.22.18-.42.39-.6.61v1.75h.96zm-2.02 2.62v5.51h1.03v-5.51H9.54zm-2.03.95v4.56h1.03v-4.56H7.51zm-2.02 1.34v3.22h1.03v-3.22H5.49zm-2.03.96v2.26h1.03v-2.26H3.46zM1.44 15.6v.98h1.03v-.98H1.44z" />
    </svg>
  )
}

export function YouTubeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

export function XIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  )
}

export function WhatsAppIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M9.53 7.03C9.36 7.03 9.09 7.1 8.86 7.35C8.63 7.6 7.98 8.22 7.98 9.47C7.98 10.72 8.9 11.93 9.02 12.1C9.15 12.27 10.8 14.96 13.41 15.98C15.58 16.83 16.02 16.66 16.49 16.62C16.96 16.58 18 16 18.21 15.42C18.42 14.84 18.42 14.34 18.36 14.24C18.3 14.13 18.13 14.07 17.87 13.94C17.62 13.81 16.38 13.2 16.15 13.12C15.92 13.03 15.76 12.99 15.59 13.24C15.43 13.5 14.95 14.07 14.81 14.24C14.67 14.4 14.53 14.42 14.28 14.3C14.03 14.17 12.97 13.82 11.72 12.71C10.74 11.84 10.08 10.76 9.89 10.43C9.69 10.1 9.87 9.92 10 9.79C10.12 9.68 10.26 9.49 10.39 9.35C10.51 9.2 10.56 9.09 10.64 8.93C10.73 8.76 10.68 8.61 10.62 8.49C10.56 8.36 10.08 7.19 9.88 6.7C9.69 6.22 9.49 6.29 9.35 6.28C9.22 6.27 9.07 6.27 8.92 6.27L9.53 7.03Z" />
    </svg>
  )
}

export function TikTokIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.86 4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.52c-.63-.44-1.12-1.05-1.41-1.76l.41-2.24z" />
    </svg>
  )
}

export function LinkedInIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.45a1.64 1.64 0 1 0 0 3.28 1.64 1.64 0 0 0 0-3.28z" />
    </svg>
  )
}

export const socialIconComponents: Record<string, React.FC<React.SVGProps<SVGSVGElement>>> = {
  telegram: TelegramIcon,
  instagram: InstagramIcon,
  soundcloud: SoundCloudIcon,
  youtube: YouTubeIcon,
  twitter: XIcon,
  facebook: FacebookIcon,
  whatsapp: WhatsAppIcon,
  tiktok: TikTokIcon,
  linkedin: LinkedInIcon,
}

// Brand-tailored hover classes for Header social icons
export const socialHoverStyles: Record<string, string> = {
  telegram: 'hover:text-[#229ED9] hover:bg-[#229ED9]/10 dark:hover:bg-[#229ED9]/15',
  instagram: 'hover:text-[#E1306C] hover:bg-[#E1306C]/10 dark:hover:bg-[#E1306C]/15',
  soundcloud: 'hover:text-[#FF5500] hover:bg-[#FF5500]/10 dark:hover:bg-[#FF5500]/15',
  youtube: 'hover:text-[#FF0000] hover:bg-[#FF0000]/10 dark:hover:bg-[#FF0000]/15',
  twitter: 'hover:text-black dark:hover:text-white hover:bg-black/10 dark:hover:bg-white/10',
  facebook: 'hover:text-[#1877F2] hover:bg-[#1877F2]/10 dark:hover:bg-[#1877F2]/15',
  whatsapp: 'hover:text-[#25D366] hover:bg-[#25D366]/10 dark:hover:bg-[#25D366]/15',
  tiktok: 'hover:text-[#EE1D52] hover:bg-[#EE1D52]/10 dark:hover:bg-[#EE1D52]/15',
  linkedin: 'hover:text-[#0A66C2] hover:bg-[#0A66C2]/10 dark:hover:bg-[#0A66C2]/15',
}

// Brand-tailored hover classes for Footer social icons (dark footer styling)
export const socialFooterHoverStyles: Record<string, string> = {
  telegram: 'hover:bg-[#229ED9] hover:border-[#229ED9] hover:text-white hover:shadow-[#229ED9]/25',
  instagram: 'hover:bg-[#E1306C] hover:border-[#E1306C] hover:text-white hover:shadow-[#E1306C]/25',
  soundcloud: 'hover:bg-[#FF5500] hover:border-[#FF5500] hover:text-white hover:shadow-[#FF5500]/25',
  youtube: 'hover:bg-[#FF0000] hover:border-[#FF0000] hover:text-white hover:shadow-[#FF0000]/25',
  twitter: 'hover:bg-white hover:text-black hover:border-white hover:shadow-white/25',
  facebook: 'hover:bg-[#1877F2] hover:border-[#1877F2] hover:text-white hover:shadow-[#1877F2]/25',
  whatsapp: 'hover:bg-[#25D366] hover:border-[#25D366] hover:text-white hover:shadow-[#25D366]/25',
  tiktok: 'hover:bg-[#EE1D52] hover:border-[#EE1D52] hover:text-white hover:shadow-[#EE1D52]/25',
  linkedin: 'hover:bg-[#0A66C2] hover:border-[#0A66C2] hover:text-white hover:shadow-[#0A66C2]/25',
}

export const socialPlatformLabels: Record<string, string> = {
  telegram: 'تليجرام',
  youtube: 'يوتيوب',
  instagram: 'انستغرام',
  twitter: 'إكس (تويتر)',
  facebook: 'فيسبوك',
  soundcloud: 'ساوند كلاود',
  whatsapp: 'واتساب',
  tiktok: 'تيك توك',
  linkedin: 'لينكد إن',
}

// Default fallback social links if none are configured in the Admin panel
export const defaultSocialLinks: SocialLinkItem[] = [
  { platform: 'telegram', url: 'https://t.me' },
  { platform: 'youtube', url: 'https://youtube.com' },
  { platform: 'instagram', url: 'https://instagram.com' },
  { platform: 'twitter', url: 'https://twitter.com' },
  { platform: 'facebook', url: 'https://facebook.com' },
  { platform: 'soundcloud', url: 'https://soundcloud.com' },
]
