'use client'
// ─────────────────────────────────────────────────────────────
//  Renewal reminder at the top of the app: shown when the signed-in
//  user's paid plan ends within 7 days or ended in the last 3
//  (same stages as the reminder emails, from /api/user/plan-status).
//  "Renew" opens checkout for the same plan and billing period.
//  Dismissing hides it until the next stage.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useLocale, useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { Link, usePathname } from '@/i18n/navigation'
import { usePlanStatusQuery } from '@/lib/query/user'
import styles from './PlanExpiryBanner.module.css'

const DISMISS_KEY = 'vedaansh:plan-expiry-dismissed'

function readDismissed(): string | null {
  try {
    return window.localStorage.getItem(DISMISS_KEY)
  } catch {
    return null
  }
}

export function PlanExpiryBanner() {
  const { status: sessionStatus } = useSession()
  const pathname = usePathname()
  const locale = useLocale()
  const t = useTranslations('common.planExpiry')
  const { data } = usePlanStatusQuery(sessionStatus === 'authenticated')
  // Bumped on dismiss so the render below reads storage again.
  const [, setDismissTick] = useState(0)

  // The pricing page carries its own renew button.
  if (!data?.stage || pathname.startsWith('/pricing')) return null

  // One key per stage and period: a new stage, or a renewed plan, shows again.
  const key = `${data.stage}:${data.expiresAt}`
  if (readDismissed() === key) return null

  const plan = t(`plans.${data.plan}`)
  const date = new Date(data.expiresAt).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
  const message = data.stage === '0d'
    ? t('ended', { plan, date })
    : data.stage === '1d'
      ? t('endsWithinDay', { plan, date })
      : t('endsInDays', { plan, date, days: data.daysLeft })

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, key)
    } catch {
      // Private mode: the banner simply stays.
    }
    setDismissTick((n) => n + 1)
  }

  return (
    <div
      role="region"
      aria-label={t('region')}
      className={`${styles.banner} ${data.stage === '0d' ? styles.ended : ''}`}
    >
      <p className={styles.copy} style={{ margin: 0 }}>
        {message}
        {data.stage !== '0d' && <span className={styles.note}>{t('noAutoRenew')}</span>}
      </p>
      <div className={styles.actions}>
        <Link href={data.renewPath} className={styles.renew}>
          {t('renew', { plan })}
        </Link>
        <button type="button" className={styles.dismiss} onClick={dismiss} aria-label={t('dismiss')}>
          <X size={18} aria-hidden />
        </button>
      </div>
    </div>
  )
}
