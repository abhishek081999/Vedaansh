// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/TransitBiWheelPanel.tsx
//  Bi-wheel chart + Moorthy Nirnaya + D9 gochar
// ─────────────────────────────────────────────────────────────

'use client'
import { useCalculateChart } from '@/features/charts/calculateQuery'
import { useTransitJsonQuery } from '@/lib/query/transit'

import React, { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaData, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { cn } from '@/lib/ui/cn'
import { analyzeD9Gochar, type D9GocharReport } from '@/lib/engine/d9Gochar'
import type { MoorthyResult } from '@/lib/engine/moorthyNirnaya'
import css from './TransitBiWheelPanel.module.css'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const CircleChakra = dynamic(
  () => import('@/features/chakra/CircleChakra').then(m => m.CircleChakra),
  { ssr: false, loading: panelLoading },
)

interface TransitBiWheelPanelProps {
  chart: ChartOutput
}

const EMPTY_MOORTHY: MoorthyResult[] = []

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function toneClass(tone: string): string {
  if (tone === 'supportive') return css['tone-supportive']
  if (tone === 'caution') return css['tone-caution']
  return css['tone-neutral']
}

export function TransitBiWheelPanel({ chart }: TransitBiWheelPanelProps) {

  const t = useTranslations('transit.biwheel')
  const { lang } = useLang()
  const [date, setDate] = useState(todayISO())
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // The transit chart for the picked date (noon, birth place, chart settings).
  const transitChartQuery = useCalculateChart({
    name: 'Transit',
    birthDate: date,
    birthTime: '12:00:00',
    birthPlace: chart.meta.birthPlace,
    latitude: chart.meta.latitude,
    longitude: chart.meta.longitude,
    timezone: chart.meta.timezone,
    settings: chart.meta.settings,
  })
  // Moorthy is supplementary: a failure there must not blank the transit chart.
  // Metal by the Moon's house from the natal Moon (weekday method shown as a note).
  const natalMoonRashi = chart.grahas.find(g => g.id === 'Mo')?.rashi
  const moorthyQuery = useTransitJsonQuery<{ data?: MoorthyResult[] }>('/api/transit/moorthy', {
    asOf: date,
    lang,
    ...(natalMoonRashi ? { moonRashi: String(natalMoonRashi) } : {}),
  })
  const transitGrahas = (transitChartQuery.data?.grahas as GrahaData[] | undefined) ?? null
  const moorthy = moorthyQuery.data?.data ?? EMPTY_MOORTHY
  const loading = transitChartQuery.isPending || moorthyQuery.isPending
  const error = transitChartQuery.isError
    ? (transitChartQuery.error instanceof Error ? transitChartQuery.error.message : t('loadFailed'))
    : null

  const d9Report: D9GocharReport | null = useMemo(() => {
    if (!transitGrahas?.length) return null
    const natalD9 = chart.vargas?.D9 ?? []
    const d9Lagna = (chart.vargaLagnas?.D9 ?? null) as Rashi | null
    return analyzeD9Gochar({
      transitGrahas,
      natalD9,
      d9Lagna,
      lang,
    })
  }, [transitGrahas, chart.vargas, chart.vargaLagnas, lang])

  const chartSize = isMobile ? 320 : 440
  const tableHeaders = [
    t('thGraha'),
    t('thD1'),
    t('thD9'),
    t('thNatalD9'),
    t('thHouseD9'),
    t('thFlags'),
  ]

  return (
    <div className={cn(css.root, isMobile && css.mobile)}>
      <div className={cn('card', css.header)}>
        <div className={css.headRow}>
          <div>
            <div className={css.eyebrow}>
              {t('eyebrow')}
            </div>
            <h2 className={css.title}>
              {t('title')}
            </h2>
          </div>
          <label className={css.dateLabel}>
            {t('dateLabel')}
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className={css.dateInput}
            />
          </label>
        </div>
      </div>

      {loading && (
        <div className={css.loading}>
          {t('loading')}
        </div>
      )}
      {error && (
        <div className={cn('card', css.error)}>{error}</div>
      )}

      {!loading && !error && transitGrahas && (
        <div className={css.grid}>
          <div className={cn('card', css.chartCard)}>
            <CircleChakra
              ascRashi={chart.lagnas.ascRashi}
              grahas={chart.grahas}
              lagnas={chart.lagnas}
              transitGrahas={transitGrahas}
              size={chartSize}
              showDegrees
              biWheel
              showTooltip
            />
            <div className={css.legend}>
              <span><span className={css.legendNatal}>●</span> {t('legendNatal')}</span>
              <span><span className={css.legendTransit}>●</span> {t('legendTransit')}</span>
            </div>
          </div>

          <div className={css.col}>
            <section className={css.section}>
              <h3 className={css.sectionTitle}>
                {t('moorthyTitle')}
              </h3>
              {moorthy.length === 0 ? (
                <div className={cn('card', css.emptyCard)}>
                  {t('moorthyEmpty')}
                </div>
              ) : (
                moorthy.map(m => (
                  <div
                    key={m.planetId}
                    className={cn('card', css.moorthyCard, toneClass(m.tone))}
                  >
                    <div className={css.moorthyHead}>
                      <strong className={css.moorthyPlanet}>{t('planetInRashi', { planet: m.planetName, rashi: m.rashiName })}</strong>
                      <span className={cn(css.metal, toneClass(m.tone))}>{m.metalLabel}</span>
                    </div>
                    <div className={css.ingress}>
                      {t('ingressLine', { date: m.ingressIso, weekday: m.weekday })}
                    </div>
                    {m.method === 'moonHouse' && (
                      <dl className={css.methods}>
                        <dt>{t('methodMoon')}</dt>
                        <dd>{m.metalLabel} · {t('methodMoonWhy', { n: m.moonHouse ?? 0 })}</dd>
                        <dt>{t('methodWeekday')}</dt>
                        <dd>
                          {m.weekdayMetalLabel} · {t('methodWeekdayWhy', { weekday: m.weekday })}
                          {m.weekdayMetal === m.metal ? ` · ${t('methodsAgree')}` : ''}
                        </dd>
                      </dl>
                    )}
                    <p className={css.summary}>
                      {m.summary}
                    </p>
                  </div>
                ))
              )}
            </section>

            {d9Report && (
              <section className={css.section}>
                <h3 className={css.sectionTitle}>
                  {d9Report.d9LagnaName
                    ? t('d9TitleWithLagna', { lagna: d9Report.d9LagnaName })
                    : t('d9Title')}
                </h3>
                {d9Report.highlights.length > 0 && (
                  <div className={cn('card', css.highlights)}>
                    {d9Report.highlights.slice(0, 3).map((h, i) => (
                      <div key={i} className={i < 2 ? css.highlight : css.highlightLast}>• {h}</div>
                    ))}
                  </div>
                )}
                <div className={cn('card', css.tableCard)}>
                  <div className={css.tableScroll}>
                    <table className={css.table}>
                      <thead>
                        <tr className={css.theadRow}>
                          {tableHeaders.map(h => (
                            <th key={h} className={css.th}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {d9Report.rows.map(r => (
                          <tr key={r.planetId} className={css.tr}>
                            <td className={css.tdPlanet}>{r.planetName}</td>
                            <td className={css.tdSecondary}>{r.transitD1Name}</td>
                            <td className={css.tdSecondary}>{r.transitD9Name}</td>
                            <td className={css.tdMuted}>{r.natalD9Name ?? '—'}</td>
                            <td className={css.tdSecondary}>{r.houseFromD9Lagna ?? '—'}</td>
                            <td className={css.tdFlags}>
                              {[
                                r.isVargottamaTransit ? t('flagVg') : null,
                                r.overNatalD9Ids.length ? `×${r.overNatalD9Ids.join(',')}` : null,
                              ].filter(Boolean).join(' ') || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      )}

      <div className={css.howto}>
        <strong className={css.howtoStrong}>{t('howToTitle')}</strong>{' '}
        {t('howToBody')}
      </div>
    </div>
  )
}
