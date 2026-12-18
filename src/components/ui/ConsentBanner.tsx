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
  // Phone pages pin nav bars to the bottom (.mobile-dash-nav, z-index 9999):
  // sit just above the highest one so they never cover the banner's buttons.
  const [lift, setLift] = useState(0)

  useEffect(() => {
    if (readConsent() === null) setOpen(true)
    const reopen = () => setOpen(true)
    window.addEventListener(OPEN_CONSENT_EVENT, reopen)
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen)
  }, [])

  useEffect(() => {
    if (!open) return
    let frame = 0
    const measure = () => {
      let top = window.innerHeight
      document.querySelectorAll<HTMLElement>('.mobile-dash-nav').forEach(el => {
        const r = el.getBoundingClientRect()
        if (r.height > 0 && r.top < top) top = r.top
      })
      setLift(Math.max(0, Math.round(window.innerHeight - top)))
    }
    // Coalesce bursts of DOM changes into one measurement per frame.
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure) }
    measure()
    // Bars are portals into <body>, can restack (inline style) or hide (drawer attribute on body).
    const mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden', 'data-drawer-open'] })
    window.addEventListener('resize', schedule)
    return () => { cancelAnimationFrame(frame); mo.disconnect(); window.removeEventListener('resize', schedule) }
  }, [open])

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
        zIndex: 10000,
        left: '1rem',
        right: '1rem',
        bottom: lift > 0 ? `${lift + 12}px` : 'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
        maxHeight: `calc(100dvh - ${lift + 96}px)`,
        overflowY: 'auto',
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
      <p style={{ margin: '0.4rem 0 0.85rem', fontSize: 'var(--text-ui)', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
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
