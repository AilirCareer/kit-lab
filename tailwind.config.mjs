/** @type {import('tailwindcss').Config} */
const config = {
  theme: {
    extend: {
      typography: {
        DEFAULT: {
          css: [
            {
              maxWidth: '68ch',
              '--tw-prose-body': 'var(--foreground)',
              '--tw-prose-headings': 'var(--foreground)',
              '--tw-prose-lead': 'var(--muted-foreground)',
              '--tw-prose-links': 'var(--primary)',
              '--tw-prose-bold': 'var(--foreground)',
              '--tw-prose-counters': 'var(--muted-foreground)',
              '--tw-prose-bullets': 'var(--muted-foreground)',
              '--tw-prose-hr': 'var(--border)',
              '--tw-prose-quotes': 'var(--foreground)',
              '--tw-prose-quote-borders': 'var(--border)',
              '--tw-prose-captions': 'var(--muted-foreground)',
              '--tw-prose-code': 'var(--foreground)',
              '--tw-prose-pre-code': 'var(--foreground)',
              '--tw-prose-pre-bg': 'var(--muted)',
              '--tw-prose-th-borders': 'var(--border)',
              '--tw-prose-td-borders': 'var(--border)',
              lineHeight: '1.65',
              h1: {
                fontWeight: '700',
                letterSpacing: '-0.025em',
                marginBottom: '0.4em',
              },
              h2: {
                fontWeight: '600',
                letterSpacing: '-0.015em',
              },
              h3: {
                fontWeight: '600',
              },
              a: {
                textUnderlineOffset: '3px',
                fontWeight: '500',
              },
            },
          ],
        },
        base: {
          css: [
            {
              fontSize: '1rem',
              h1: {
                fontSize: '2.25rem',
                lineHeight: '1.2',
              },
              h2: {
                fontSize: '1.5rem',
                lineHeight: '1.3',
              },
            },
          ],
        },
        md: {
          css: [
            {
              fontSize: '1.0625rem',
              h1: {
                fontSize: '3rem',
                lineHeight: '1.15',
              },
              h2: {
                fontSize: '1.75rem',
                lineHeight: '1.25',
              },
            },
          ],
        },
      },
    },
  },
}

export default config
