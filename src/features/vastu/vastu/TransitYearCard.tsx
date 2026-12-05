'use client'
import { useTransitJsonQuery } from '@/lib/query/transit'
// ─────────────────────────────────────────────────────────────
//  This year's Vastu — which zones Jupiter and Saturn highlight
//  over the next 12 months. Spans come from the public
//  /api/transit/slow-spans (no birth data is sent).
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Lock } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { transitVastuYear, type TransitSpanLike, type TransitZonePeriod, type VastuZoneScore } from '@/lib/engine/astroVastu'
import { cn } from '@/lib/ui/cn'
import css from './TransitYearCard.module.css'

interface Props {
  ascRashi: number
  zoneScores8: readonly VastuZoneScore[]
  showFull: boolean
  dirName: (code: string) => string
  gname: (id: string) => string
  rname: (n: number) => string
}

const PLANET_CLASS = { Ju: css.Ju, Sa: css.Sa } as const

export function TransitYearCard({ ascRashi, zoneScores8, showFull, dirName, gname, rname }: Props) {
  const t = useTranslations('vastu.transit')
  const locale = useLocale()
  const spansQuery = useTransitJsonQuery<{ data: TransitSpanLike[] }>('/api/transit/slow-spans', { years: '2' })
  const spans = spansQuery.data?.data ?? null
  const failed = spansQuery.isError

  const periods = useMemo(
    () => (spans ? transitVastuYear(spans, ascRashi, zoneScores8) : []),
    [spans, ascRashi, zoneScores8],
  )
  const fmt = new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const day = (iso: string) => fmt.format(new Date(`${iso}T12:00:00Z`))
  const current = periods.filter(p => p.current)
  const later = periods.filter(p => !p.current)

  const renderNow = (p: TransitZonePeriod) => (
    <div key={`${p.planet}-${p.start}`} className={css.now}>
      <div className={cn(css.planet, PLANET_CLASS[p.planet])}>
        {gname(p.planet)} · {t('inSign', { rashi: rname(p.rashi), house: p.house })}
      </div>
      <div className={css.nowHead}>
        <span className={css.zone}>{dirName(p.zone)}</span>
        <span className={css.score}>{p.zoneScore}%</span>
      </div>
      <div className={css.until}>{t('until', { date: day(p.end) })}</div>
      <p className={css.advice}>
        {t(`advice.${p.planet}`, { zone: dirName(p.zone) })}
      </p>
    </div>
  )

  return (
    <section className={cn('card', css.card)} aria-labelledby="vastu-transit-title">
      <h3 id="vastu-transit-title" className={css.title}>{t('title')}</h3>
      <p className={css.subtitle}>{t('subtitle')}</p>

      {failed ? (
        <p role="status" className={css.status}>{t('failed')}</p>
      ) : !spans ? (
        <p className={css.status}>{t('loading')}</p>
      ) : (
        <>
          <div className={css.nowList}>{current.map(renderNow)}</div>
          {showFull ? (
            later.length > 0 && (
              <div className={css.later}>
                <div className={css.kicker}>{t('changes')}</div>
                <ol className={css.list}>
                  {later.map(p => (
                    <li key={`${p.planet}-${p.start}`} className={css.item}>
                      <span className={css.date}>{day(p.start)}</span>
                      <span className={cn(css.bold, PLANET_CLASS[p.planet])}>{gname(p.planet)}</span>
                      <span>{t('moves', { rashi: rname(p.rashi), zone: dirName(p.zone) })}</span>
                      <span className={css.itemScore}>{p.zoneScore}%</span>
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
        </>
      )}
    </section>
  )
}
