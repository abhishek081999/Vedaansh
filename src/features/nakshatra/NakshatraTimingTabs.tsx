'use client'
// Nakshatra timing tabs: best days, muhurta and panchaka.
import { useState, useMemo, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/query/api'
import { Check, Lightbulb } from 'lucide-react'
import { checkPanchaka } from '@/lib/engine/nakshatraAdvanced'
import { getMonthlyForecast, getNakshatraMuhurtaRating } from '@/lib/engine/nakshatraRemedies'
import { NAKSHATRA_NAMES as NAK_NAMES } from '@/types/astrology'
import type { ChartOutput } from '@/types/astrology'
import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import styles from './NakshatraPanel.module.css'
import { ACTIVITY_DEFS, RATING_CLASS, qualityClass } from './nakshatraShared'

export function BestDaysTab({ birthNakIdx, chart }: { birthNakIdx: number; chart: ChartOutput }) {
  const t = useTranslations('nakshatra.bestDays')
  const { lang, hi } = useLang()
  const nm = (en: string) => (hi ? termHi(en) : en)
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const ayanamsha = chart.meta?.settings?.ayanamsha ?? DEFAULT_AYANAMSHA
  // Moon's real star per day (Swiss Ephemeris, ~sunrise in the viewer's time zone).
  const [moonDays, setMoonDays] = useState<{ key: string; naks: number[] } | null>(null)
  const [moonError, setMoonError] = useState(false)
  const monthKey = `${year}-${month}-${ayanamsha}`
  useEffect(() => {
    let cancelled = false
    setMoonError(false)
    const tzOffset = -new Date(year, month - 1, 15).getTimezoneOffset()
    const qs = new URLSearchParams({ year: String(year), month: String(month), tzOffset: String(tzOffset), ayanamsha: String(ayanamsha) })
    apiFetch<{ data: { days: { nakshatraIndex: number }[] } }>(`/api/nakshatra/moon-calendar?${qs}`)
      .then(j => {
        if (cancelled) return
        setMoonDays({ key: monthKey, naks: j.data.days.map(d => d.nakshatraIndex) })
      })
      .catch(() => { if (!cancelled) setMoonError(true) })
    return () => { cancelled = true }
  }, [year, month, ayanamsha, monthKey])
  const naks = moonDays?.key === monthKey ? moonDays.naks : null
  const days = useMemo(() => (naks ? getMonthlyForecast(birthNakIdx, naks, year, month, lang) : []), [birthNakIdx, naks, year, month, lang])
  const yearOptions = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 1 + i)
  const top3 = useMemo(() => [...days].sort((a, b) => b.score - a.score).slice(0, 3), [days])
  const MONTHS = t.raw('months') as string[]
  const WEEKDAYS = t.raw('weekdays') as string[]

  return (
    <div className={styles.stack}>
      <div className={styles.monthBar}>
        <div>
          <h3 className={styles.monthTitle}>{t('title')}</h3>
          <span className={styles.monthSub}>{t('bestFor', { month: MONTHS[month - 1], year })}</span>
        </div>
        <div className={styles.selectRow}>
          <select className={styles.select} value={month} onChange={e => setMonth(Number(e.target.value))} aria-label={t('monthAria')}>
            {MONTHS.map((m, i) => <option key={`${m}-${i}`} value={i + 1}>{m}</option>)}
          </select>
          <select className={styles.select} value={year} onChange={e => setYear(Number(e.target.value))} aria-label={t('yearAria')}>
            {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {!naks && <p className={styles.lead}>{moonError ? t('moonFailed') : t('moonLoading')}</p>}

      <div className={styles.highlightGrid}>
        {top3.map((d, i) => (
          <div key={d.dayOfMonth} className={cn(styles.highlightCard, qualityClass(d.quality))}>
            <span className={styles.rank}>0{i + 1}</span>
            <div className={styles.dayName}>{d.dayName}</div>
            <div className={styles.dayNum}>{d.dayOfMonth}</div>
            <div className={styles.dayNak}>{nm(d.nakshatra)}</div>
            <div className={styles.dayTara}>{t('taraSuffix', { tara: nm(d.tara) })}</div>
          </div>
        ))}
      </div>

      <div className={styles.calendar}>
        <div className={styles.calGrid}>
          {WEEKDAYS.map(d => (
            <div key={d} className={styles.calHead}>{d}</div>
          ))}
          {Array.from({ length: days[0]?.date.getDay() ?? 0 }).map((_, i) => <div key={`e${i}`} />)}
          {days.map(d => {
            const isToday = d.date.toDateString() === new Date().toDateString()
            return (
              <div
                key={d.dayOfMonth}
                title={`${d.dayName}: ${nm(d.nakshatra)} — ${nm(d.tara)}`}
                className={cn(styles.calCell, qualityClass(d.quality), isToday && styles.calToday)}
              >
                <div className={styles.calDate}>{d.dayOfMonth}</div>
                <div className={styles.calTara}>{nm(d.tara)}</div>
                {d.panchaka && <div className={styles.panchakaDot} />}
                {isToday && <div className={styles.todayMark} />}
              </div>
            )
          })}
        </div>
        <div className={styles.legend}>
          {(['auspicious', 'neutral', 'inauspicious'] as const).map(q => (
            <div key={q} className={styles.legendItem}>
              <span className={cn(styles.swatch, qualityClass(q))} />
              {t(q)}
            </div>
          ))}
          <div className={styles.legendItem}>
            <span className={styles.swatchDot} />
            {t('panchaka')}
          </div>
        </div>
      </div>

      <div className={styles.tip}>
        <Lightbulb className={styles.tipIcon} size={16} aria-hidden />
        <p>
          <strong>{t('planningStrong')}</strong>
          {t.rich('planningBody', {
            teal: (c) => <span className={styles.emTeal}>{c}</span>,
            gold: (c) => <span className={styles.emGold}>{c}</span>,
            rose: (c) => <span className={styles.emRose}>{c}</span>,
          })}
        </p>
      </div>
    </div>
  )
}

export function MuhurtaTab({ nakIdx }: { nakIdx: number }) {
  const t = useTranslations('nakshatra.muhurtaTab')
  const { lang, hi } = useLang()
  const ratings = useMemo(
    () => ACTIVITY_DEFS.map(a => ({ ...a, ...getNakshatraMuhurtaRating(nakIdx, a.id, lang) })),
    [nakIdx, lang],
  )
  const starName = hi ? termHi(NAK_NAMES[nakIdx]) : NAK_NAMES[nakIdx]
  return (
    <div className={styles.stack}>
      <p className={styles.lead}>
        {t('lead', { name: starName })}
      </p>
      <div className={styles.activityGrid}>
        {ratings.map(r => (
          <div key={r.id} className={styles.activityCard}>
            <div className={styles.activityTop}>
              <r.Icon size={16} aria-hidden />
              <span className={cn(styles.ratingPill, RATING_CLASS[r.rating])}>
                {t(`ratings.${r.rating}`)}
              </span>
            </div>
            <div className={styles.activityName}>{t(`activities.${r.labelKey}`)}</div>
            <div className={styles.activityNote}>{r.note}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function PanchakaTab({ grahas }: { grahas: ChartOutput['grahas'] }) {
  const t = useTranslations('nakshatra.panchaka')
  const { hi, lang } = useLang()
  const nm = (en: string) => (hi ? termHi(en) : en)
  const panchaka = useMemo(() => grahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id)).map(g => ({ graha: g.id, name: g.name, ...checkPanchaka(g.nakshatraIndex, lang) })), [grahas, lang])
  const allNaks = useMemo(() => NAK_NAMES.map((_, i) => checkPanchaka(i, lang)), [lang])
  const hits = panchaka.filter(p => p.panchaka)
  return (
    <div className={styles.stack}>
      <p className={styles.lead}>{t('lead')}</p>
      <div className={styles.alertList}>
        {hits.map(p => (
          <div key={p.graha} className={styles.alertCard}>
            <span className={styles.glyph}>{p.graha}</span>
            <div>
              <div className={styles.alertTitle}>
                {t('inStar', { name: nm(p.name), nakshatra: nm(p.nakshatraName) })}
              </div>
              <div className={styles.alertKind}>{p.panchaka}</div>
              <div className={styles.alertBody}>{p.description}</div>
            </div>
          </div>
        ))}
        {hits.length === 0 && (
          <div className={styles.clearState}>
            <Check size={16} aria-hidden />
            {t('clear')}
          </div>
        )}
      </div>
      <div>
        <div className={styles.sectionHead}>
          <h3 className={styles.sectionTitle}>{t('starMap')}</h3>
          <div className={styles.sectionRule} />
        </div>
        <div className={styles.nakGrid}>
          {allNaks.map((n, i) => {
            const hp = panchaka.find(p => p.nakshatraIndex === i)
            return (
              <div key={n.nakshatraName} className={cn(styles.nakCell, n.panchaka && styles.nakCellHot)}>
                <div>
                  <div className={styles.nakName}>{nm(n.nakshatraName)}</div>
                  {n.panchaka && <div className={styles.nakKind}>{n.panchaka.replace(' Panchaka', '')}</div>}
                </div>
                {hp && <span className={styles.glyph}>{hp.graha}</span>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
