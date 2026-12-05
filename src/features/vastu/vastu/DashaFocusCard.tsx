'use client'
// ─────────────────────────────────────────────────────────────
//  Dasha-timed Vastu — which zones the running Vimshottari
//  periods point to, and the antardashas that follow.
// ─────────────────────────────────────────────────────────────
import { useLocale, useTranslations } from 'next-intl'
import { Lock } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import type { DashaPeriodFocus, DashaVastuFocus } from '@/lib/engine/astroVastu'
import { cn } from '@/lib/ui/cn'
import css from './DashaFocusCard.module.css'

const ACTION_CLASS = { activate: css.activate, maintain: css.maintain, balance: css.balance } as const

interface Props {
  focus: DashaVastuFocus
  showFull: boolean
  dirName: (code: string) => string
  gname: (id: string) => string
}

export function DashaFocusCard({ focus, showFull, dirName, gname }: Props) {
  const t = useTranslations('vastu.dashaFocus')
  const locale = useLocale()
  const tag = locale === 'hi' ? 'hi-IN' : 'en-IN'
  const fmt = new Intl.DateTimeFormat(tag, { month: 'short', year: 'numeric' })
  const fmtDay = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' })
  /** Short periods (under ~3 months) need the day to be readable. */
  const SHORT_MS = 90 * 24 * 3600 * 1000
  const range = (p: DashaPeriodFocus) => {
    const f = p.end.getTime() - p.start.getTime() < SHORT_MS ? fmtDay : fmt
    return `${f.format(p.start)} – ${f.format(p.end)}`
  }

  const renderPeriod = (p: DashaPeriodFocus, kind: 'maha' | 'antar') => {
    return (
      <div key={kind} className={cn(css.period, ACTION_CLASS[p.action])}>
        <div className={css.kind}>{t(kind)}</div>
        <div className={css.periodHead}>
          <span className={css.lord}>{gname(p.lord)} → {dirName(p.zone)}</span>
          <span className={css.score}>{p.zoneScore}%</span>
        </div>
        <div className={css.until}>{t('until', { date: (p.end.getTime() - p.start.getTime() < SHORT_MS ? fmtDay : fmt).format(p.end) })}</div>
        <div className={css.action}>
          {t(`action.${p.action}`, { zone: dirName(p.zone), graha: gname(p.lord) })}
        </div>
      </div>
    )
  }

  return (
    <section className={cn('card', css.card)} aria-labelledby="vastu-dasha-focus">
      <h3 id="vastu-dasha-focus" className={css.title}>{t('title')}</h3>
      <p className={css.subtitle}>{t('subtitle')}</p>

      <div className={css.periods}>
        {renderPeriod(focus.maha, 'maha')}
        {showFull && focus.antar && renderPeriod(focus.antar, 'antar')}
      </div>

      {showFull ? (
        focus.upcoming.length > 0 && (
          <div className={css.next}>
            <div className={css.kicker}>{t('next')}</div>
            <ol className={css.list}>
              {focus.upcoming.map(u => (
                <li key={u.start.toISOString()} className={cn(css.item, ACTION_CLASS[u.action])}>
                  <span className={css.dot} aria-hidden />
                  <span className={css.range}>{range(u)}</span>
                  <span className={css.bold}>{gname(u.lord)} → {dirName(u.zone)}</span>
                  <span className={css.short}>{t(`short.${u.action}`)} · {u.zoneScore}%</span>
                </li>
              ))}
            </ol>
          </div>
        )
      ) : (
        <div className={css.locked}>
          <Lock size={12} aria-hidden className={css.lockIcon} />
          {t('locked')}{' '}
          <Link href="/pricing" className={css.goldLink}>{t('lockedCta')}</Link>
        </div>
      )}
    </section>
  )
}
