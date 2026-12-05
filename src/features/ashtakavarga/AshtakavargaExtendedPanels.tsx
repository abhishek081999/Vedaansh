// ─────────────────────────────────────────────────────────────
//  src/features/ashtakavarga/AshtakavargaExtendedPanels.tsx
//  Prastara, Rekhas, Sodhya guide, Kakshya timeline panels
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Spinner } from '@/components/ui/primitives/Spinner'
import { ASHTAKAVARGA_CONTRIBUTORS } from '@/lib/engine/ashtakavarga'
import {
  aggregateKakshyaTimeline,
  buildKakshyaTransitWatch,
  kakshyaNote,
} from '@/lib/engine/ashtakavargaKakshya'
import { analyzeSodhyaPindas } from '@/lib/engine/ashtakavargaSodhyaGuide'
import { datesFromToday, useTransitPlanetsForDates } from '@/lib/query/transit'
import type { AshtakavargaResult, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { RASHI_SHORT, DEFAULT_AYANAMSHA } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import styles from '@/features/ashtakavarga/AshtakavargaWorkspace.module.css'
import css from './AshtakavargaExtendedPanels.module.css'
import { cn } from '@/lib/ui/cn'

const BAV_PLANET_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'As'] as const
type BavPlanet = (typeof BAV_PLANET_ORDER)[number]

const CONTRIBUTOR_LABELS: Record<string, string> = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn', As: 'Lagna',
}


function signName(rashi: number, hi: boolean): string {
  const r = rashi as Rashi
  return hi ? (RASHI_HI[r] ?? String(rashi)) : (RASHI_SHORT[r] ?? String(rashi))
}

function contributorName(id: string, hi: boolean): string {
  if (id === 'As') return hi ? 'लग्न' : 'Lagna'
  return hi ? (GRAHA_HI[id as GrahaId] ?? CONTRIBUTOR_LABELS[id] ?? id) : (CONTRIBUTOR_LABELS[id] ?? id)
}

export function PrastaraTable({
  ashtakavarga,
  ascRashi,
  columnMode,
}: {
  ashtakavarga: AshtakavargaResult
  ascRashi: number
  columnMode: 'rasi' | 'house'
}) {
  const t = useTranslations('ashtakavarga')
  const { hi } = useLang()
  const [planet, setPlanet] = useState<BavPlanet>('Su')
  const prastara = ashtakavarga.prastara?.[planet]

  if (!ashtakavarga.prastara) {
    return (
      <div className={cn('card', css.empty)}>
        {t('extended.recalcPrastara')}
      </div>
    )
  }

  const colIndices = Array.from({ length: 12 }, (_, i) => i)
  const colLabel = (i: number) => {
    if (columnMode === 'house') {
      const rashi = ((ascRashi - 1 + i) % 12) + 1
      return `${hi ? t('insights.house', { n: i + 1 }) : `H${i + 1}`}\n${signName(rashi, hi)}`
    }
    return signName(i + 1, hi)
  }

  const reorderFlags = (flags: number[]) => {
    if (columnMode === 'rasi') return flags
    return colIndices.map((h) => {
      const rashi = ((ascRashi - 1 + h) % 12)
      return flags[rashi] ?? 0
    })
  }

  return (
    <div className={css.stack}>
      <div className={cn('card', css.pad)}>
        <p className={css.intro}>
          {t('extended.prastaraIntro')}
        </p>
        <div className={styles.planetGrid}>
          {BAV_PLANET_ORDER.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlanet(p)}
              className={`${styles.planetBtn} ${planet === p ? styles.planetBtnActive : ''}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {prastara ? (
        <div className={`card no-scrollbar ${styles.tableWrap}`}>
          <div className={styles.tableHint}>{t('table.swipe')}</div>
          <p className={css.tableTitle}>
            {t('extended.prastaraTitle', { planet })}
          </p>
          <table className={styles.dataTable}>
            <thead>
              <tr className={css.headRow}>
                <th className={css.thName}>{t('extended.contributor')}</th>
                {colIndices.map((i) => (
                  <th key={i} className={css.thCol}>
                    {colLabel(i)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ASHTAKAVARGA_CONTRIBUTORS.map((c) => {
                const flags = reorderFlags(prastara.byContributor[c] ?? Array(12).fill(0))
                return (
                  <tr key={c} className={css.bodyRow}>
                    <td className={css.tdName}>
                      {c} <span className={css.contribName}>({contributorName(c, hi)})</span>
                    </td>
                    {flags.map((v, i) => (
                      <td key={i} className={cn(css.flag, v && css.flagOn)}>
                        {v ? '●' : '·'}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  )
}

export function RekhasView({
  ashtakavarga,
  ascRashi,
  NorthIndianChart,
}: {
  ashtakavarga: AshtakavargaResult
  ascRashi: number
  NorthIndianChart: React.ComponentType<{
    valuesByRashi: number[]
    ascRashi: number
    title: string
    size?: number
  }>
}) {
  const t = useTranslations('ashtakavarga')
  const rekhas = ashtakavarga.rekhas
  const [view, setView] = useState<'rekhas' | 'bindus'>('rekhas')

  if (!rekhas) {
    return (
      <div className={cn('card', css.empty)}>
        {t('extended.recalcRekha')}
      </div>
    )
  }

  const display = view === 'rekhas' ? rekhas : ashtakavarga.sav
  const total = display.reduce((a, b) => a + b, 0)

  return (
    <div className={css.stack}>
      <div className={cn('card', css.toolbar)}>
        <span className={css.explain}>
          {t('extended.rekhaExplain')}
        </span>
        <span className={css.toggles}>
          {(['rekhas', 'bindus'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cn(css.toggle, view === v && css.toggleOn)}
            >
              {v === 'rekhas' ? t('extended.rekhas') : t('extended.savBindus')}
            </button>
          ))}
        </span>
      </div>
      <NorthIndianChart valuesByRashi={display} ascRashi={ascRashi} title={view === 'rekhas' ? t('extended.rekhaChart') : t('extended.savChart')} size={320} />
      <div className={cn('card', css.totalCard)}>
        {t('extended.total', { what: view === 'rekhas' ? t('extended.rekhas') : t('tabs.sav') })} <b className={css.teal}>{total}</b>
      </div>
    </div>
  )
}

export function SodhyaGuidePanel({ ashtakavarga }: { ashtakavarga: AshtakavargaResult }) {
  const t = useTranslations('ashtakavarga')
  const { lang } = useLang()
  const guide = useMemo(() => analyzeSodhyaPindas(ashtakavarga, lang), [ashtakavarga, lang])

  if (!guide) {
    return (
      <div className={cn('card', css.empty)}>
        {t('extended.recalcSodhya')}
      </div>
    )
  }

  const bandTone = (band: string) => {
    if (band === 'exceptional' || band === 'strong') return css.teal
    if (band === 'weak') return css.rose
    return css.gold
  }

  return (
    <div className={css.stack}>
      <div className={cn('card', css.padLg)}>
        <p className={css.heading}>{t('extended.sodhyaTitle')}</p>
        <p className={css.summary}>{guide.summary}</p>
      </div>
      <div className={styles.sodhyaGrid}>
        {guide.readings.map((r) => (
          <div key={r.planet} className={cn('card', css.padSm)}>
            <div className={css.split}>
              <span className={css.name}>{r.name}</span>
              <span className={cn(css.name, bandTone(r.band))}>{r.sodhyaPinda}</span>
            </div>
            <p className={cn(css.bandLabel, bandTone(r.band))}>{r.bandLabel}</p>
            <p className={css.reading}>{r.reading}</p>
            <p className={css.eventNote}>{r.eventNote}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export function KakshyaTimeline({
  ashtakavarga,
  transitGrahas,
  ayanamsha,
}: {
  ashtakavarga: AshtakavargaResult
  transitGrahas?: GrahaData[]
  ayanamsha?: string
}) {
  const t = useTranslations('ashtakavarga')
  const { lang } = useLang()

  const currentRows = useMemo(() => {
    if (!transitGrahas?.length || !ashtakavarga.prastara) return []
    return buildKakshyaTransitWatch(ashtakavarga, transitGrahas)
  }, [ashtakavarga, transitGrahas])

  // Next 90 days; each date is a cached transit query (shared with the grid's 30-day forecast).
  const timelineDates = useMemo(() => datesFromToday([0, 5, 10, 15, 20, 25, 30, 45, 60, 75, 90]), [])
  const timelineTransits = useTransitPlanetsForDates(ashtakavarga.prastara ? timelineDates : null, ayanamsha ?? DEFAULT_AYANAMSHA)
  const loading = timelineTransits.loading
  const timeline = useMemo(
    () => (timelineTransits.samples ? aggregateKakshyaTimeline(timelineTransits.samples as { date: string; grahas: GrahaData[] }[], ashtakavarga) : null),
    [timelineTransits.samples, ashtakavarga],
  )

  if (!ashtakavarga.prastara) {
    return (
      <div className={cn('card', css.empty)}>
        {t('extended.recalcKakshya')}
      </div>
    )
  }

  return (
    <div className={css.stack}>
      <div className={cn('card', css.padLg)}>
        <p className={css.heading}>{t('extended.kakshyaNow')}</p>
        <p className={css.explainNote}>
          {t('extended.kakshyaExplain')}
        </p>
        {currentRows.length === 0 ? (
          <p className={css.message}>{t('extended.transitMissing')}</p>
        ) : (
          <div className={styles.cardGrid}>
            {currentRows.map((row) => (
              <div key={row.planet} className={cn(css.watch, row.hasBindu && css.watchBindu)}>
                <div className={cn(css.split, css.splitSm)}>
                  <span className={css.name}>{row.planet}</span>
                  <span className={cn(css.watchState, row.hasBindu ? css.teal : css.rose)}>
                    {row.hasBindu ? t('extended.bindu') : t('extended.noBindu')}
                  </span>
                </div>
                <p className={cn(css.reading, css.readingTight)}>{kakshyaNote(row, lang)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={cn('card', css.padLg)}>
        <p className={cn(css.heading, css.headingGap)}>{t('extended.timeline')}</p>
        {loading ? (
          <div className={css.loading}>
            <Spinner size={18} label={t('extended.loading')} />
            {t('extended.loadingDots')}
          </div>
        ) : !timeline ? (
          <p className={css.message}>{t('extended.timelineMissing')}</p>
        ) : (
          <div className={styles.statGrid}>
            {timeline.map((row) => {
              const tone = row.tag === 'best' ? css.teal : row.tag === 'good' ? css.gold : css.rose
              return (
                <div key={row.date} className={css.day}>
                  <div className={cn(css.split, css.splitXs)}>
                    <span className={css.date}>{row.date}</span>
                    <span className={cn(css.score, tone)}>{row.score}</span>
                  </div>
                  <p className={css.favLine}>
                    {t('extended.favLine', { fav: row.favorableCount, unfav: row.unfavorableCount })}
                  </p>
                  <p className={cn(css.tag, tone)}>{t(`read.tag.${row.tag}`)}</p>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

