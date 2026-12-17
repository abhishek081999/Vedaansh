// ─────────────────────────────────────────────────────────────
//  src/features/home/RamanYogas.tsx
//  B. V. Raman's 300 combinations checked against the chart,
//  shown under the classical yoga cards in the Yogas section.
// ─────────────────────────────────────────────────────────────
'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { GRAHA_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { ramanChartFromOutput, readRaman300, type RamanFinding, type RamanStatus } from '@/lib/engine/raman300'
import { cn } from '@/lib/ui/cn'
import css from './RamanYogas.module.css'

type Filter = 'found' | 'absent' | 'all'
type RamanChartInput = Pick<ChartOutput, 'grahas' | 'lagnas' | 'meta' | 'upagrahas' | 'shadbala'>

const STATUS_KEY: Record<RamanStatus, 'statusPresent' | 'statusAbsent' | 'statusUnknown'> = {
  present: 'statusPresent', absent: 'statusAbsent', unknown: 'statusUnknown',
}

function Row({ f }: { f: RamanFinding }) {
  const t = useTranslations('chart.yogas.raman')
  const { hi } = useLang()
  return (
    <details className={cn(css.row, css[f.status])}>
      <summary className={css.rowHead}>
        <span className={css.no}>{f.no}</span>
        <span className={cn(css.dot, css[f.nature])} title={t(f.nature)} aria-hidden />
        <span className={css.name}>{f.name}</span>
        {f.status === 'present' && f.planets.length > 0 && (
          <span className={css.planets}>
            {f.planets.map(p => (hi ? GRAHA_HI[p as GrahaId] : GRAHA_NAMES[p as GrahaId]) ?? p).join(' · ')}
          </span>
        )}
        <span className={cn(css.badge, css[f.status])}>{t(STATUS_KEY[f.status])}</span>
      </summary>
      <dl className={css.body}>
        <dt>{t('rule')}</dt>
        <dd>{f.rule}</dd>
        <dt>{t('result')}</dt>
        <dd>{f.effect} <span className={cn(css.nature, css[f.nature])}>({t(f.nature)})</span></dd>
        {f.meaning && (
          <>
            <dt>{t('meaning')}</dt>
            <dd className={css.meaning}>{f.meaning}</dd>
          </>
        )}
      </dl>
    </details>
  )
}

export function RamanYogas({ chart }: { chart: RamanChartInput }) {
  const t = useTranslations('chart.yogas.raman')
  const { lang } = useLang()
  const [filter, setFilter] = useState<Filter>('found')

  const reading = useMemo(() => {
    try {
      return readRaman300(ramanChartFromOutput(chart), lang === 'hi' ? 'hi' : 'en')
    } catch {
      return null
    }
  }, [chart, lang])

  if (!reading) return null

  const shown = reading.findings.filter(f =>
    filter === 'all' ? true : filter === 'found' ? f.status === 'present' : f.status !== 'present')
  const groups: Array<{ label: string; items: RamanFinding[] }> = []
  for (const f of shown) {
    const last = groups[groups.length - 1]
    if (last && last.label === f.groupLabel) last.items.push(f)
    else groups.push({ label: f.groupLabel, items: [f] })
  }

  const filters: Array<[Filter, string]> = [
    ['found', t('filterFound')], ['absent', t('filterAbsent')], ['all', t('filterAll')],
  ]

  return (
    <section className={css.root} aria-labelledby="raman300-title">
      <header className={css.head}>
        <h3 id="raman300-title" className={css.title}>{t('title')}</h3>
        <div className={css.bar}>
          <span className={css.count}>{t('found', { n: reading.present })}</span>
          {reading.unknown > 0 && <span className={css.unknownCount}>{t('needData', { n: reading.unknown })}</span>}
          <div className={css.filters} role="group">
            {filters.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={filter === id}
                className={cn(css.filter, filter === id && css.active)} onClick={() => setFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {groups.length === 0 ? (
        <p className={css.none}>{t('none')}</p>
      ) : (
        <div className={css.list}>
          {groups.map((g, i) => (
            <div key={`${g.label}-${i}`} className={css.group}>
              <div className={css.groupHead}>
                <span>{g.label}</span>
                <span className={css.groupCount}>{g.items.length}</span>
              </div>
              {g.items.map(f => <Row key={f.no} f={f} />)}
            </div>
          ))}
        </div>
      )}

    </section>
  )
}
