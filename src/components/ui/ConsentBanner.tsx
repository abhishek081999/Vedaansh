'use client'
// Analytics consent. Until the visitor chooses, PostHog runs memory-only and GA runs
// in consent-mode "denied" (cookieless pings). Re-openable via openConsentSettings().

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import {
  OPEN_CONSENT_EVENT,
  openConsentSettings,
  readConsent,
  writeConsent,
  type ConsentChoice,
} from '@/lib/monitoring/consent'
import { applyAnalyticsConsent } from '@/lib/monitoring/analytics'

type Gtag = (...args: unknown[]) => void

function applyGoogleConsent(choice: ConsentChoice) {
  const gtag = (window as unknown as { gtag?: Gtag }).gtag
  gtag?.('consent', 'update', { analytics_storage: choice })
}

export function ConsentBanner() {
  const t = useTranslations('common.consent')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (readConsent() === null) setOpen(true)
    const reopen = () => setOpen(true)
    window.addEventListener(OPEN_CONSENT_EVENT, reopen)
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen)
  }, [])

  if (!open) return null

  const choose = (choice: ConsentChoice) => {
    writeConsent(choice)
    applyAnalyticsConsent(choice)
    applyGoogleConsent(choice)
    setOpen(false)
  }

  return (
    <section
      role="dialog"
      aria-live="polite"
      aria-label={t('title')}
      style={{
        position: 'fixed',
        zIndex: 1000,
        left: '1rem',
        right: '1rem',
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
        maxWidth: 440,
        marginLeft: 'auto',
        padding: '1rem 1.1rem',
        background: 'var(--surface-2)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md, 12px)',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.28)',
      }}
    >
      <p style={{ margin: 0, fontWeight: 600 }}>{t('title')}</p>
      <p style={{ margin: '0.4rem 0 0.85rem', fontSize: '0.88rem', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
        {t('body')}{' '}
        <Link href="/privacy" style={{ color: 'var(--text-gold, var(--gold))' }}>
          {t('privacyLink')}
        </Link>
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => choose('denied')}>
          {t('decline')}
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => choose('granted')}>
          {t('accept')}
        </button>
      </div>
    </section>
  )
}

export function ConsentSettingsButton() {
  const t = useTranslations('common.consent')
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={openConsentSettings}
    >
      {t('settings')}
    </button>
  )
}
