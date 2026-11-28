import React from 'react'
import { cn } from '@/core/utilities/ui'

interface BrandEmblemProps {
  variant?: 'not-found' | 'server-error' | 'generic'
  className?: string
}

/**
 * BrandEmblem renders an authentic, geometrically crafted Islamic architectural medallion.
 * Built with pure mathematical SVG curves (archway, mihrab contour, 8-pointed star)
 * matching the aesthetic of Al-Moqawem Center and Ayatollah Sheikh Isa Qassim portal.
 *
 * Designed according to Impeccable guidelines:
 * - Deterministic, crisp vector linework (no fuzzy sketch/doodle SVG)
 * - Restrained palette (Crimson #6a0000, antique gold #c59b27, dark slate)
 * - Zero artificial glowing halos; genuine elevation and depth
 */
export const BrandEmblem: React.FC<BrandEmblemProps> = ({
  variant = 'not-found',
  className,
}) => {
  return (
    <div
      className={cn(
        'relative mx-auto flex items-center justify-center select-none',
        className,
      )}
      aria-hidden="true"
    >
      {/* Subtle architectural background plate */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-b from-[#6a0000]/10 via-[#6a0000]/5 to-transparent dark:from-[#f87171]/15 dark:via-[#f87171]/5 dark:to-transparent blur-xl" />

      {/* Main SVG Medallion */}
      <svg
        viewBox="0 0 160 160"
        className="relative h-28 w-28 sm:h-32 sm:w-32 drop-shadow-md text-[#6a0000] dark:text-[#f87171] transition-transform duration-500 hover:scale-[1.02]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer ornamental perimeter with 8-fold radial nodes */}
        <circle
          cx="80"
          cy="80"
          r="74"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        <circle
          cx="80"
          cy="80"
          r="68"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.35"
        />

        {/* 8-Pointed Star (Rub el Hizb) geometric framework */}
        <g stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.5">
          <rect
            x="32"
            y="32"
            width="96"
            height="96"
            rx="4"
            transform="rotate(0 80 80)"
            className="fill-background/40"
          />
          <rect
            x="32"
            y="32"
            width="96"
            height="96"
            rx="4"
            transform="rotate(45 80 80)"
            className="fill-background/40"
          />
        </g>

        {/* Decorative gold/amber inner ring */}
        <circle
          cx="80"
          cy="80"
          r="52"
          stroke="#c59b27"
          strokeWidth="1"
          strokeOpacity="0.6"
        />

        {variant === 'not-found' ? (
          /* Architectural Gateway / Archway Motif for 404 */
          <g>
            {/* Islamic Pointed Arch (Mihrab contour) */}
            <path
              d="M 54 116 V 78 C 54 62 66 50 80 44 C 94 50 106 62 106 78 V 116"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Inner parallel arch line */}
            <path
              d="M 60 116 V 80 C 60 67 69 57 80 52 C 91 57 100 67 100 80 V 116"
              stroke="#c59b27"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
            {/* Keystar / Finial at the apex */}
            <circle cx="80" cy="44" r="2.5" fill="#c59b27" />
            <line
              x1="80"
              y1="36"
              x2="80"
              y2="41"
              stroke="#c59b27"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Archway base plinth */}
            <line
              x1="48"
              y1="116"
              x2="112"
              y2="116"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Compass / Path indicator star inside the archway */}
            <g transform="translate(80, 84)">
              <circle r="6" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
              <circle r="2" fill="currentColor" />
              <line x1="0" y1="-12" x2="0" y2="12" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
              <line x1="-12" y1="0" x2="12" y2="0" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
            </g>
          </g>
        ) : (
          /* Protective Emblem / Insignia for Server & Runtime Error */
          <g>
            {/* Stately central crest contour */}
            <path
              d="M 80 46 L 108 58 V 84 C 108 102 96 114 80 120 C 64 114 52 102 52 84 V 58 Z"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="fill-background/80"
            />
            {/* Inner gold crest accent */}
            <path
              d="M 80 54 L 102 64 V 83 C 102 97 92 107 80 112 C 68 107 58 97 58 83 V 64 Z"
              stroke="#c59b27"
              strokeWidth="1"
              strokeOpacity="0.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Elegant warning / pause marker in center */}
            <line
              x1="80"
              y1="68"
              x2="80"
              y2="88"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="80" cy="98" r="2" fill="currentColor" />
          </g>
        )}
      </svg>
    </div>
  )
}
