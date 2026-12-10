// ─────────────────────────────────────────────────────────────
//  src/features/transit/OverviewDashaSection.tsx
//  Transit Overview: the running Vimshottari path (MD → AD → PD), where
//  each dasha lord is transiting now (from the Moon and the Lagna), and
//  the full dasha tree.
// ─────────────────────────────────────────────────────────────

'use client'

import React, { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import { DashaTree } from '@/features/dasha/DashaTree'
import {
  OVERVIEW_GRAHAS,
  buildComparison,
  type ComparisonRow,
  type OverviewDasha,
} from '@/lib/engine/gocharOverview'
import { isGocharPlanet } from '@/lib/engine/gocharRules'
import { grahaName, rashiName } from '@/i18n/jyotish'
import type { AppLocale } from '@/i18n/config'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaData, type GrahaId, type UserPlan } from '@/types/astrology'
import css from './transit-overview.module.css'

const STATUS_TONE = { favourable: 'var(--teal)', vedha: 'var(--amber)', unfavourable: 'var(--rose)' } as const

interface Props {
  chart: ChartOutput
  transit: ChartOutput
  dasha: OverviewDasha | null
  userPlan: UserPlan
}

export function OverviewDashaSection({ chart, transit, dasha, userPlan }: Props) {
  const t = useTranslations('transit.overview.dashaSection')
  const tc = useTranslations('transit.overview.chart')
  const locale = useLocale() as AppLocale

  const nine = (gs: readonly GrahaData[]) => gs.filter(g => (OVERVIEW_GRAHAS as readonly string[]).includes(g.id))
  const { fromMoon, fromLagna } = useMemo(() => {
    const natal = nine(chart.grahas)
    const tr = nine(transit.grahas)
    return {
      fromMoon: buildComparison(natal, chart.lagnas.ascRashi, tr, 'moon'),
      fromLagna: buildComparison(natal, chart.lagnas.ascRashi, tr, 'lagna'),
    }
  }, [chart, transit])

  const graha = (id: string) => grahaName(id as GrahaId, locale, GRAHA_NAMES[id as GrahaId] ?? id)
  const dateFmt = (iso: string) =>
    new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))

  const lords: Array<{ role: 'md' | 'ad' | 'pd'; lord: string; end?: string }> = dasha
    ? [
        { role: 'md' as const, lord: dasha.md, end: dasha.mdEnd },
        ...(dasha.ad ? [{ role: 'ad' as const, lord: dasha.ad, end: dasha.adEnd }] : []),
        ...(dasha.pd ? [{ role: 'pd' as const, lord: dasha.pd, end: dasha.pdEnd }] : []),
      ]
    : []

  const cell = (row: ComparisonRow | undefined) =>
    row ? (
      <>
        <span style={{ color: STATUS_TONE[row.status] }}>{tc(`gocharShort.${row.status}`)}</span>
        <span className={css.sub}>{tc('houseN', { n: row.transit.house })}</span>
      </>
    ) : '—'

  return (
    <section className={cn('card', css.dashaSection)} aria-labelledby="ov-dasha">
      <div className={css.tableHead}>
        <h3 id="ov-dasha" className={css.sectionTitle}>{t('title')}</h3>
        <p className={css.note}>{t('hint')}</p>
      </div>

      {lords.length > 0 && (
        <div className={css.tableScroll}>
          <table className={cn(css.table, css.tableSmall)}>
            <thead>
              <tr>
                <th>{t('col.period')}</th>
                <th>{t('col.lord')}</th>
                <th>{t('col.ends')}</th>
                <th>{t('col.natal')}</th>
                <th>{t('col.transitSign')}</th>
                <th>{tc('col.fromMoon')}</th>
                <th>{tc('col.fromLagna')}</th>
              </tr>
            </thead>
            <tbody>
              {lords.map(l => {
                const id = isGocharPlanet(l.lord) ? l.lord : null
                const lagnaRow = id ? fromLagna.rows.find(r => r.id === id) : undefined
                const moonRow = id ? fromMoon.rows.find(r => r.id === id) : undefined
                return (
                  <tr key={l.role}>
                    <th scope="row">{t(`role.${l.role}`)}</th>
                    <td>{graha(l.lord)}</td>
                    <td className={css.mono}>{l.end ? dateFmt(l.end) : '—'}</td>
                    <td>
                      {lagnaRow?.natal
                        ? <>{rashiName(lagnaRow.natal.rashi, locale, RASHI_NAMES[lagnaRow.natal.rashi])}<span className={css.sub}>{tc('houseN', { n: lagnaRow.natal.house })}</span></>
                        : '—'}
                    </td>
                    <td>{lagnaRow ? rashiName(lagnaRow.transit.rashi, locale, RASHI_NAMES[lagnaRow.transit.rashi]) : '—'}</td>
                    <td>{cell(moonRow)}</td>
                    <td>{cell(lagnaRow)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {chart.dashas?.vimshottari?.length ? (
        <div className={css.dashaTree}>
          <DashaTree
            nodes={chart.dashas.vimshottari}
            birthDate={new Date(chart.meta.birthDate)}
            maxDepth={userPlan === 'free' ? 4 : 6}
          />
        </div>
      ) : null}
    </section>
  )
}
