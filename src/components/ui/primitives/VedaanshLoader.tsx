import React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import { Spinner } from './Spinner'

export interface VedaanshLoaderProps {
  message?: string
  size?: number
  showBrand?: boolean
  fullScreen?: boolean
  className?: string
  style?: React.CSSProperties
}

export function VedaanshLoader({
  message,
  size = 40,
  showBrand = false,
  fullScreen = false,
  className,
  style,
}: VedaanshLoaderProps) {
  const t = useTranslations('common.a11y')
  const content = (
    <div
      className={cn(className)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: message || showBrand ? '1rem' : undefined,
        ...style,
      }}
    >
      <Spinner size={size} label={message ?? t('loadingBrand')} />
      {message ? (
        <p
          style={{
            fontSize: 'var(--text-ui)',
            color: 'var(--text-muted)',
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontStyle: 'normal',
            textAlign: 'center',
          }}
        >
          {message}
        </p>
      ) : null}
      {showBrand ? (
        <p
          style={{
            fontSize: 'var(--text-xs)',
            letterSpacing: 0,
            color: 'var(--text-muted)',
            textTransform: 'none',
            margin: 0,
          }}
        >
          Vedaansh
        </p>
      ) : null}
    </div>
  )

  if (fullScreen) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={t('loadingPage')}
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-page, #121212)',
          zIndex: 9999,
        }}
      >
        {content}
      </div>
    )
  }

  return content
}
