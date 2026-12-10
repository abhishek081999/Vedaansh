// ─────────────────────────────────────────────────────────────
//  src/features/transit/OverviewChartSection.tsx
//  Transit Overview: chart with natal + transit planets, counted from the
//  Lagna or the Moon, in D1 or D9; then natal vs transit planet details
//  (gochar from the Moon and from the Lagna) and upagrahas.
// ─────────────────────────────────────────────────────────────

'use client'

import React, { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import {
  OVERVIEW_GRAHAS,
  buildComparison,
  buildUpagrahaRows,
  toVarga,
  type ComparisonRow,
  type OverviewRef,
  type OverviewVarga,
  type PlacedPoint,
} from '@/lib/engine/gocharOverview'
import type { GocharStatus } from '@/lib/engine/gocharRules'
import { grahaName, rashiName, term } from '@/i18n/jyotish'
import type { AppLocale } from '@/i18n/config'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaData, type GrahaId, type Rashi } from '@/types/astrology'
import css from './transit-overview.module.css'

const STATUS_TONE: Record<GocharStatus, string> = {
  favourable: 'var(--teal)',
  vedha: 'var(--amber)',
  unfavourable: 'var(--rose)',
}

function fmtDeg(d: number): string {
  const deg = Math.floor(d)
  const min = Math.floor((d - deg) * 60)
  return `${deg}°${String(min).padStart(2, '0')}'`
}

interface Props {
  chart: ChartOutput
  /** Transit chart for now (D1 grahas, upagrahas). */
  transit: ChartOutput
}

export function OverviewChartSection({ chart, transit }: Props) {
  const t = useTranslations('transit.overview.chart')
  const ts = useTranslations('transit.overview.status')
  const locale = useLocale() as AppLocale
  const [ref, setRef] = useState<OverviewRef>('lagna')
  const [varga, setVarga] = useState<OverviewVarga>('D1')

  const nine = (gs: readonly GrahaData[]) => gs.filter(g => (OVERVIEW_GRAHAS as readonly string[]).includes(g.id))

  // Both charts are always shown; the D1 / D9 switch picks which one the tables read.
  const views = useMemo(() => {
    const d1 = {
      natal: nine(chart.grahas),
      asc: chart.lagnas.ascRashi,
      transit: nine(transit.grahas),
    }
    const d9 = {
      natal: nine(chart.vargas?.D9 ?? toVarga(chart.grahas, 'D9')),
      asc: (chart.vargaLagnas?.D9 ?? chart.lagnas.ascRashi) as Rashi,
      transit: toVarga(nine(transit.grahas), 'D9'),
    }
    return { D1: d1, D9: d9 }
  }, [chart, transit])
  const natalGrahas = views[varga].natal
  const ascRashi = views[varga].asc
  const transitGrahas = views[varga].transit

  const selected = useMemo(() => buildComparison(natalGrahas, ascRashi, transitGrahas, ref, varga), [natalGrahas, ascRashi, transitGrahas, ref, varga])
  const fromMoon = useMemo(() => buildComparison(natalGrahas, ascRashi, transitGrahas, 'moon', varga), [natalGrahas, ascRashi, transitGrahas, varga])
  const fromLagna = useMemo(() => buildComparison(natalGrahas, ascRashi, transitGrahas, 'lagna', varga), [natalGrahas, ascRashi, transitGrahas, varga])
  const upagrahas = useMemo(
    () => buildUpagrahaRows(chart.upagrahas, transit.upagrahas, selected.refRashi, varga),
    [chart.upagrahas, transit.upagrahas, selected.refRashi, varga],
  )

  const graha = (id: GrahaId) => grahaName(id, locale, GRAHA_NAMES[id] ?? id)
  const rashi = (r: Rashi) => rashiName(r, locale, RASHI_NAMES[r])
  const refLabel = t(`ref.${ref}`)

  const place = (p: PlacedPoint | null) =>
    p ? (
      <>
        <span className={css.mono}>{rashi(p.rashi)} {fmtDeg(p.degreeInSign)}</span>
        <span className={css.sub}>{t('houseN', { n: p.house })}</span>
      </>
    ) : '—'

  const status = (row: ComparisonRow | undefined) =>
    row ? (
      <>
        <span style={{ color: STATUS_TONE[row.status] }}>{t(`gocharShort.${row.status}`)}</span>
        <span className={css.sub}>
          {t('houseN', { n: row.transit.house })}
          {row.vedhaBy ? ` · ${ts('vedhaBy', { planet: graha(row.vedhaBy) })}` : ''}
        </span>
      </>
    ) : '—'

  return (
    <>
      <section className={cn('card', css.chartSection)} aria-labelledby="ov-chart">
        <div className={css.chartHead}>
          <div>
            <h3 id="ov-chart" className={css.sectionTitle}>{t('title')}</h3>
            <p className={css.note}>{t('hint', { ref: refLabel })}</p>
          </div>
          <div className={css.toggles}>
            <Segmented
              label={t('refLabel')}
              value={ref}
              options={[{ id: 'lagna', label: t('ref.lagna') }, { id: 'moon', label: t('ref.moon') }]}
              onChange={v => setRef(v as OverviewRef)}
            />
          </div>
        </div>
        <div className={css.chartPair}>
          {(['D1', 'D9'] as const).map(v => (
            <figure key={v} className={css.chartCell}>
              <figcaption className={css.chartCaption}>{t(`varga.${v}`)}</figcaption>
              <ChakraSelector
                ascRashi={views[v].asc}
                grahas={views[v].natal}
                lagnas={chart.lagnas}
                vargaName={v}
                transitGrahas={views[v].transit}
                initialLagnaSource={ref === 'moon' ? 'chandra' : 'natal'}
                defaultStyle={chart.meta.settings?.chartStyle}
                size={270}
              />
            </figure>
          ))}
        </div>
      </section>

      <section className="card" aria-labelledby="ov-planets">
        <div className={css.tableHead}>
          <div>
            <h3 id="ov-planets" className={css.sectionTitle}>{t('planetsTitle')}</h3>
            <p className={css.note}>{t('planetsHint', { ref: refLabel, varga })}</p>
          </div>
          <Segmented
            label={t('vargaLabel')}
            value={varga}
            options={[{ id: 'D1', label: t('varga.D1') }, { id: 'D9', label: t('varga.D9') }]}
            onChange={v => setVarga(v as OverviewVarga)}
          />
        </div>
        <div className={css.tableScroll}>
          <table className={cn(css.table, css.tableMid)}>
            <thead>
              <tr>
                <th>{t('col.planet')}</th>
                <th>{t('col.natal')}</th>
                <th>{t('col.transit')}</th>
                <th>{t('col.fromMoon')}</th>
                <th>{t('col.fromLagna')}</th>
                <th>{t('col.over')}</th>
              </tr>
            </thead>
            <tbody>
              {selected.rows.map(r => (
                <tr key={r.id}>
                  <th scope="row">
                    {graha(r.id)}
                    {r.transit.retro && r.id !== 'Ra' && r.id !== 'Ke' && <span className={css.flag}>{t('retro')}</span>}
                  </th>
                  <td>{place(r.natal)}</td>
                  <td>{place(r.transit)}</td>
                  <td>{status(fromMoon.rows.find(x => x.id === r.id))}</td>
                  <td>{status(fromLagna.rows.find(x => x.id === r.id))}</td>
                  <td>
                    {r.overNatalSign && <span className={css.sub}>{t('ownSign')}</span>}
                    {r.overNatal.length
                      ? <span className={css.sub}>{t('overNatal', { planets: r.overNatal.map(graha).join(', ') })}</span>
                      : !r.overNatalSign && '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {upagrahas.length > 0 && (
        <section className="card" aria-labelledby="ov-upa">
          <div className={css.tableHead}>
            <h3 id="ov-upa" className={css.sectionTitle}>{t('upaTitle')}</h3>
            <p className={css.note}>{t('upaHint', { ref: refLabel, varga })}</p>
          </div>
          <div className={css.tableScroll}>
            <table className={cn(css.table, css.tableSmall)}>
              <thead>
                <tr>
                  <th>{t('col.upagraha')}</th>
                  <th>{t('col.natal')}</th>
                  <th>{t('col.transit')}</th>
                </tr>
              </thead>
              <tbody>
                {upagrahas.map(u => (
                  <tr key={u.id}>
                    <th scope="row">{term(u.name, locale)}</th>
                    <td>{place(u.natal)}</td>
                    <td>{place(u.transit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}

function Segmented(props: { label: string; value: string; options: Array<{ id: string; label: string }>; onChange: (v: string) => void }) {
  return (
    <div className={css.segmented} role="group" aria-label={props.label}>
      {props.options.map(o => (
        <button
          key={o.id}
          type="button"
          aria-pressed={props.value === o.id}
          className={cn(css.segBtn, props.value === o.id && css.segBtnOn)}
          onClick={() => props.onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
