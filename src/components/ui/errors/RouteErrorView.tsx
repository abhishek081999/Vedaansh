'use client'
// Shared screen for App Router error.tsx boundaries. Reports to Sentry once per error.

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useEffect } from 'react'
import { reportError } from '@/lib/monitoring/reportError'

export interface RouteErrorViewProps {
  error: Error & { digest?: string }
  reset: () => void
  /** Feature area for the Sentry tag, e.g. "prashna". */
  area: string
  /** Root boundary fills the viewport; feature boundaries sit inside their layout. */
  fullHeight?: boolean
}

export function RouteErrorView({ error, reset, area, fullHeight = false }: RouteErrorViewProps) {
  const t = useTranslations('common.errorPage')

  useEffect(() => {
    reportError(error, { area, digest: error.digest })
  }, [error, area])

  return (
    <div
      role="alert"
      style={{
        minHeight: fullHeight ? '100dvh' : '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1.5rem',
        padding: '3rem 1.5rem',
        background: fullHeight ? 'var(--bg-page, #121212)' : 'transparent',
        textAlign: 'center',
      }}
    >
      <Image src="/veda-icon.png" alt="" width={64} height={64} style={{ opacity: 0.5 }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--bad)', margin: 0 }}>
          {t('eyebrow')}
        </p>
        <h1
          style={{
            fontFamily: 'var(--font-display, "Newsreader", serif)',
            fontSize: 'clamp(1.8rem, 5vw, 2.8rem)',
            fontWeight: 400,
            color: 'var(--text-primary, #f0ecff)',
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          {t('title')}
        </h1>
        <p
          style={{
            color: 'var(--text-muted, #7a7498)',
            fontSize: 'var(--text-base)',
            maxWidth: 400,
            margin: '0.25rem auto 0',
            lineHeight: 1.6,
          }}
        >
          {t('body')}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.5rem' }}>
        <button type="button" onClick={reset} className="btn btn-primary">
          {t('tryAgain')}
        </button>
        <Link href="/" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
          {t('goHome')}
        </Link>
      </div>

      {error.digest && (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted, #7a7498)', fontFamily: 'monospace', marginTop: '0.5rem' }}>
          {t('errorId', { digest: error.digest })}
        </p>
      )}
    </div>
  )
}
