'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { DashaNode, GrahaData, GrahaId, Rashi, ShadbalaPlanet, ShadbalaResult } from '@/types/astrology'
import { SthanaBalaAnalysisPanel } from '@/features/strength/SthanaBalaAnalysisPanel'
import { KalaBalaAnalysisPanel } from '@/features/strength/KalaBalaAnalysisPanel'
import { DigDrigChestaAnalysisPanel } from '@/features/strength/DigDrigChestaAnalysisPanel'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import sbCss from './ShadbalaTotalChart.module.css'
import styles from './ShadbalaTable.module.css'
import { cn } from '@/lib/ui/cn'

const ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const
type PlanetCode = (typeof ORDER)[number]

const PLANET_NAMES: Record<PlanetCode, string> = {
  Su: 'Sun',
  Mo: 'Moon',
  Ma: 'Mars',
  Me: 'Mercury',
  Ju: 'Jupiter',
  Ve: 'Venus',
  Sa: 'Saturn',
}

const PLANET_SYMBOL: Record<PlanetCode, string> = {
  Su: 'Su',
  Mo: 'Mo',
  Ma: 'Ma',
  Me: 'Me',
  Ju: 'Ju',
  Ve: 'Ve',
  Sa: 'Sa',
}

const COMPONENTS: Array<{ key: keyof ShadbalaPlanet; label: string }> = [
  { key: 'sthanaBala', label: 'Sthana' },
  { key: 'digBala', label: 'Dig' },
  { key: 'kalaBala', label: 'Kala' },
  { key: 'chestaBala', label: 'Chesta' },
  { key: 'naisargikaBala', label: 'Naisargika' },
  { key: 'drikBala', label: 'Drik' },
]

function statusColor(ratio: number) {
  if (ratio >= 1.2) return 'var(--teal)'
  if (ratio >= 1.0) return 'var(--text-gold)'
  if (ratio >= 0.85) return 'var(--amber)'
  return 'var(--rose)'
}

function statusKey(ratio: number): 'excellent' | 'strong' | 'average' | 'weak' {
  if (ratio >= 1.2) return 'excellent'
  if (ratio >= 1.0) return 'strong'
  if (ratio >= 0.85) return 'average'
  return 'weak'
}

function bandText(
  t: (key: string) => string,
  band: string | undefined,
  ratio: number,
) {
  const known = band === 'excellent' || band === 'strong' || band === 'average' || band === 'weak'
  return known ? t(`quality.${band}`) : t(`status.${statusKey(ratio)}`)
}

function toShash(rupa: number) {
  return rupa * 60
}

function ClassicMetricCharts({ planets }: { planets: Record<string, ShadbalaPlanet> }) {
  const t = useTranslations('chartTools.shadbala')
  const metrics = [
    { key: 'sthanaBala' as const, title: t('metric.sthanaBala'), scale: 60, decimals: 1 },
    { key: 'kalaBala' as const, title: t('metric.kalaBala'), scale: 60, decimals: 1 },
    { key: 'digBala' as const, title: t('metric.digBala'), scale: 60, decimals: 1 },
    { key: 'chestaBala' as const, title: t('metric.chestaBala'), scale: 60, decimals: 1 },
    { key: 'drikBala' as const, title: t('metric.drikBala'), scale: 60, decimals: 1 },
    { key: 'naisargikaBala' as const, title: t('metric.naisargikaBala'), scale: 60, decimals: 1 },
    { key: 'totalShash' as const, title: t('metric.totalShash'), scale: 1, decimals: 0 },
    { key: 'total' as const, title: t('metric.total'), scale: 1, decimals: 2 },
    { key: 'ratio' as const, title: t('metric.ratio'), scale: 100, decimals: 0 },
  ]

  return (
    <div className={styles.metricGrid}>
      {metrics.map((metric) => (
        <MetricBarCard
          key={metric.key}
          title={metric.title}
          values={ORDER.map((id) => ((planets[id]?.[metric.key] as number) ?? 0) * metric.scale)}
          decimals={metric.decimals}
        />
      ))}
    </div>
  )
}

function MetricBarCard({
  title,
  values,
  decimals,
  barHeight = 62,
}: {
  title: string
  values: number[]
  decimals: number
  barHeight?: number
}) {
  const max = Math.max(...values.map((v) => Math.abs(v)), 1)
  const large = barHeight > 62
  return (
    <div className={cn(styles.metricCard, large && styles.large)}>
      <div className={styles.metricTitle}>{title}</div>
      <div className={styles.bars} style={{ minHeight: barHeight + 28 }}>
        {values.map((v, idx) => {
          const h = Math.max(2, (Math.abs(v) / max) * barHeight)
          return (
            <div key={ORDER[idx]} className={styles.barCol}>
              <div className={styles.barVal}>{v.toFixed(decimals)}</div>
              <div className={cn(styles.barSlot, v < 0 && styles.barSlotNeg)} style={{ height: barHeight + 4 }}>
                <div className={cn(styles.bar, v < 0 && styles.barNeg)} style={{ height: h }} />
              </div>
              <div className={styles.barCode}>{ORDER[idx]}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Compact Shadbala chart for dashboards: rupas per planet against the BPHS minimum. */
export function ShadbalaTotalChart({ shadbala }: { shadbala: ShadbalaResult }) {
  const t = useTranslations('chartTools.shadbala')
  const { hi } = useLang()
  const rows = ORDER.map((id) => {
    const p = shadbala.planets[id]
    return { id, total: p?.total ?? 0, required: p?.required ?? 0 }
  })
  const scale = Math.max(...rows.map((r) => Math.max(r.total, r.required)), 1) * 1.08
  const byRatio = (pick: (x: number, y: number) => boolean) =>
    rows.reduce((a, r) => (pick(r.total / (r.required || 1), a.total / (a.required || 1)) ? r : a), rows[0])
  const strongest = rows.find((r) => r.id === shadbala.strongest) ?? byRatio((x, y) => x > y)
  const weakest = rows.find((r) => r.id === shadbala.weakest) ?? byRatio((x, y) => x < y)
  const name = (id: PlanetCode) => (hi ? GRAHA_HI[id] : PLANET_NAMES[id])

  const below = rows.filter((r) => r.required > 0 && r.total < r.required)

  return (
    <div className={`${sbCss.root} sb-total`}>
      <div className={sbCss.layout}>
        <div className={sbCss.chart}>
          <div className={sbCss.plot} role="img" aria-label={t('dash.aria')}>
            {rows.map((r) => {
              const low = r.required > 0 && r.total < r.required
              return (
                <div
                  key={r.id}
                  className={sbCss.col}
                  title={t('dash.tip', { planet: name(r.id), total: r.total.toFixed(2), min: r.required.toFixed(2) })}
                >
                  <span className={`${sbCss.val}${low ? ` ${sbCss.valLow}` : ''}`}>{r.total.toFixed(2)}</span>
                  <div className={sbCss.track}>
                    <div
                      className={`${sbCss.bar}${low ? ` ${sbCss.barLow}` : ''}`}
                      style={{ height: `${Math.max(2, (r.total / scale) * 100)}%` }}
                    />
                    {r.required > 0 && <span className={sbCss.min} style={{ bottom: `${(r.required / scale) * 100}%` }} />}
                  </div>
                </div>
              )
            })}
          </div>
          <div className={sbCss.labels} aria-hidden>
            {rows.map((r) => (
              <div key={r.id}>
                <div className={sbCss.code}>{r.id}</div>
                <div className={sbCss.req}>{t('dash.minOf', { n: r.required.toFixed(1) })}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={sbCss.stats}>
          <div className={sbCss.tile}>
            <div className={sbCss.tileLabel}>{t('strongest')}</div>
            <div className={sbCss.tileVal} style={{ color: 'var(--teal)' }}>
              {strongest.id}<span className={sbCss.tileSub}>{strongest.total.toFixed(2)} R</span>
            </div>
          </div>
          <div className={sbCss.tile}>
            <div className={sbCss.tileLabel}>{t('weakest')}</div>
            <div className={sbCss.tileVal} style={{ color: 'var(--rose)' }}>
              {weakest.id}<span className={sbCss.tileSub}>{weakest.total.toFixed(2)} R</span>
            </div>
          </div>
          <div className={sbCss.tile}>
            <div className={sbCss.tileLabel}>
              <span className={sbCss.legend}><span aria-hidden className={sbCss.legendLine} />{t('dash.belowMin')}</span>
            </div>
            <div className={sbCss.tileVal} style={{ color: below.length ? 'var(--rose)' : 'var(--teal)' }}>
              {below.length ? below.map((r) => r.id).join(' · ') : t('dash.none')}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Parashara's Light-style worksheet (all balas in Shashtiamsas) ──────────────
// Classical minimum requirement per individual bala (Virupas / Shashtiamsas).
const COMPONENT_MIN_SHASH = { sthana: 165, dig: 35, kala: 112, chesta: 50, ayana: 30 }

const SH = (v?: number) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

type WkRow =
  | { kind: 'section'; label: string }
  | { kind: 'item'; label: string; get: (p: ShadbalaPlanet) => number }
  | { kind: 'subtotal'; label: string; get: (p: ShadbalaPlanet) => number }

type SummaryRow = { label: string; get: (p: ShadbalaPlanet) => number; fmt: (n: number) => string; strong?: boolean; ratio?: boolean }

function PLWorksheet({ planets }: { planets: Record<string, ShadbalaPlanet> }) {
  const t = useTranslations('chartTools.shadbala')
  const { hi } = useLang()
  const planetName = (id: PlanetCode) => (hi ? GRAHA_HI[id] : PLANET_NAMES[id])
  const rows: WkRow[] = [
    { kind: 'section', label: t('wk.sthanaSection') },
    { kind: 'item', label: t('wk.uccha'), get: (p) => SH(p.details?.sthana?.uccha) },
    { kind: 'item', label: t('wk.saptavargaja'), get: (p) => SH(p.details?.sthana?.saptavargaja) },
    { kind: 'item', label: t('wk.ojhayugma'), get: (p) => SH(p.details?.sthana?.ojhayugma) },
    { kind: 'item', label: t('wk.kendradi'), get: (p) => SH(p.details?.sthana?.kendradi) },
    { kind: 'item', label: t('wk.drekkana'), get: (p) => SH(p.details?.sthana?.drekkana) },
    { kind: 'subtotal', label: t('wk.sthanaSub'), get: (p) => SH(p.componentShash?.sthana) },
    { kind: 'subtotal', label: t('wk.digSub'), get: (p) => SH(p.componentShash?.dig) },
    { kind: 'section', label: t('wk.kalaSection') },
    { kind: 'item', label: t('wk.nata'), get: (p) => SH(p.details?.kala?.natha) },
    { kind: 'item', label: t('wk.paksha'), get: (p) => SH(p.details?.kala?.paksha) },
    { kind: 'item', label: t('wk.tribhaga'), get: (p) => SH(p.details?.kala?.tribhaga) },
    { kind: 'item', label: t('wk.varsha'), get: (p) => SH(p.details?.kala?.varsha) },
    { kind: 'item', label: t('wk.maasa'), get: (p) => SH(p.details?.kala?.maasa) },
    { kind: 'item', label: t('wk.vaara'), get: (p) => SH(p.details?.kala?.vaara) },
    { kind: 'item', label: t('wk.hora'), get: (p) => SH(p.details?.kala?.hora) },
    { kind: 'item', label: t('wk.ayana'), get: (p) => SH(p.details?.kala?.ayana) },
    { kind: 'item', label: t('wk.yuddha'), get: (p) => SH(p.details?.kala?.yuddha) },
    { kind: 'subtotal', label: t('wk.kalaSub'), get: (p) => SH(p.componentShash?.kala) },
    { kind: 'subtotal', label: t('wk.chestaSub'), get: (p) => SH(p.componentShash?.chesta) },
    { kind: 'subtotal', label: t('wk.naisargikaSub'), get: (p) => SH(p.componentShash?.naisargika) },
    { kind: 'subtotal', label: t('wk.drigSub'), get: (p) => SH(p.componentShash?.drik) },
  ]

  const summary: SummaryRow[] = [
    { label: t('wk.total'), get: (p) => SH(p.totalShash), fmt: (n) => n.toFixed(2), strong: true },
    { label: t('wk.rupas'), get: (p) => SH(p.total), fmt: (n) => n.toFixed(2), strong: true },
    { label: t('wk.minimum'), get: (p) => SH(p.required) * 60, fmt: (n) => n.toFixed(0), ratio: true },
    { label: t('wk.pctRequired'), get: (p) => SH(p.ratio), fmt: (n) => n.toFixed(2), ratio: true },
    { label: t('wk.sthanaPct'), get: (p) => SH(p.componentShash?.sthana) / COMPONENT_MIN_SHASH.sthana, fmt: (n) => n.toFixed(2), ratio: true },
    { label: t('wk.digPct'), get: (p) => SH(p.componentShash?.dig) / COMPONENT_MIN_SHASH.dig, fmt: (n) => n.toFixed(2), ratio: true },
    { label: t('wk.kalaPct'), get: (p) => SH(p.componentShash?.kala) / COMPONENT_MIN_SHASH.kala, fmt: (n) => n.toFixed(2), ratio: true },
    { label: t('wk.chestaPct'), get: (p) => SH(p.componentShash?.chesta) / COMPONENT_MIN_SHASH.chesta, fmt: (n) => n.toFixed(2), ratio: true },
    { label: t('wk.ayanaPct'), get: (p) => SH(p.details?.kala?.ayana) / COMPONENT_MIN_SHASH.ayana, fmt: (n) => n.toFixed(2), ratio: true },
  ]

  const cell = (v: number, opts?: { strong?: boolean }) => (
    <td className={cn(styles.wkCell, opts?.strong && styles.wkCellStrong, v < 0 && styles.wkCellNeg)}>
      {v.toFixed(2)}
    </td>
  )

  return (
    <div className={styles.scrollX}>
      <table className={styles.wkTable}>
        <thead>
          <tr className={styles.wkHeadRow}>
            <th className={styles.wkCorner}>{t('balaHeader')}</th>
            {ORDER.map((id) => (
              <th key={id} className={styles.wkPlanet}>
                {planetName(id)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            if (row.kind === 'section') {
              return (
                <tr key={`sec-${i}`}>
                  <td colSpan={8} className={styles.wkSection}>
                    {row.label}
                  </td>
                </tr>
              )
            }
            const isSub = row.kind === 'subtotal'
            return (
              <tr key={`${row.label}-${i}`} className={cn(styles.wkRow, isSub && styles.wkRowSub)}>
                <td className={cn(styles.wkLabel, isSub && styles.wkLabelSub)}>
                  {row.label}
                </td>
                {ORDER.map((id) => {
                  const p = planets[id]
                  const v = p ? row.get(p) : 0
                  return (
                    <React.Fragment key={id}>
                      {cell(v, { strong: isSub })}
                    </React.Fragment>
                  )
                })}
              </tr>
            )
          })}

          <tr>
            <td colSpan={8} className={styles.spacer} />
          </tr>

          {summary.map((row, i) => (
            <tr key={`sum-${i}`} className={cn(styles.wkRow, row.strong && styles.wkRowSub)}>
              <td className={cn(styles.sumLabel, row.strong && styles.sumLabelStrong)}>
                {row.label}
              </td>
              {ORDER.map((id) => {
                const p = planets[id]
                const v = p ? row.get(p) : 0
                const below = Boolean(row.ratio) && v < 1
                return (
                  <td key={`${row.label}-${id}`} className={cn(styles.wkCell, row.strong && styles.wkCellStrong, below && styles.wkCellNeg)}>
                    {row.fmt(v)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.footnote}>
        {t('footnote')}
      </div>
    </div>
  )
}

export function ShadbalaTable({
  shadbala,
  hideDetails = false,
  variant = 'full',
  dashaNodes,
  grahas,
  ascRashi,
  showSthanaAnalysis = true,
  showKalaAnalysis = true,
  showDigDrigChestaAnalysis = true,
}: {
  shadbala: ShadbalaResult
  hideDetails?: boolean
  variant?: 'full' | 'widget'
  /** Vimshottari (or other) nodes — used for current/next MD cues. */
  dashaNodes?: DashaNode[]
  grahas?: GrahaData[]
  ascRashi?: Rashi
  showSthanaAnalysis?: boolean
  showKalaAnalysis?: boolean
  showDigDrigChestaAnalysis?: boolean
}) {
  const t = useTranslations('chartTools.shadbala')
  const { hi } = useLang()
  const planetName = (id: string) => {
    const code = id as PlanetCode
    return hi && code in GRAHA_HI ? GRAHA_HI[code as GrahaId] : (PLANET_NAMES[code] ?? id)
  }
  const labelOf = (band: string | undefined, ratio: number) => bandText((key) => t(key as 'status.excellent'), band, ratio)
  const [active, setActive] = useState<PlanetCode>('Su')
  const [matrixView, setMatrixView] = useState<'worksheet' | 'rupas'>('worksheet')
  const planets = shadbala.planets

  const ranked = useMemo(
    () => ORDER.map((id) => planets[id]).filter(Boolean).sort((a, b) => b.total - a.total),
    [planets],
  )

  const strongest = (shadbala.strongest as PlanetCode) in PLANET_NAMES ? (shadbala.strongest as PlanetCode) : 'Su'
  const weakest = (shadbala.weakest as PlanetCode) in PLANET_NAMES ? (shadbala.weakest as PlanetCode) : 'Sa'
  const avgRatio = shadbala.averageRatio ?? (ranked.length ? ranked.reduce((s, p) => s + p.ratio, 0) / ranked.length : 0)



  if (variant === 'widget') {
    return (
      <div className={cn('card', styles.widget)}>
        <div className="label-caps">{t('snapshot')}</div>
        <div className={styles.widgetGrid}>
          <div className={styles.widgetTile}>
            <div className={styles.widgetLabel}>{t('strongest')}</div>
            <div className={styles.widgetValue}>{planetName(strongest)}</div>
          </div>
          <div className={styles.widgetTile}>
            <div className={styles.widgetLabel}>{t('weakest')}</div>
            <div className={styles.widgetValue}>{planetName(weakest)}</div>
          </div>
          <div className={styles.widgetTile}>
            <div className={styles.widgetLabel}>{t('avgRatio')}</div>
            <div className={styles.widgetValue}>{avgRatio.toFixed(2)}x</div>
          </div>
        </div>
        {showSthanaAnalysis ? (
          <SthanaBalaAnalysisPanel shadbala={shadbala} dashaNodes={dashaNodes} grahas={grahas} compact />
        ) : null}
        {showKalaAnalysis ? (
          <KalaBalaAnalysisPanel
            shadbala={shadbala}
            dashaNodes={dashaNodes}
            grahas={grahas}
            ascRashi={ascRashi}
            compact
          />
        ) : null}
        {showDigDrigChestaAnalysis ? (
          <DigDrigChestaAnalysisPanel
            shadbala={shadbala}
            dashaNodes={dashaNodes}
            grahas={grahas}
            ascRashi={ascRashi}
            compact
          />
        ) : null}
      </div>
    )
  }

  return (
    <div className={styles.root}>
      <div className={cn('card', styles.hero)}>
        <div className={styles.heroHead}>
          <div>
            <div className="label-caps">{t('classicalTitle')}</div>
            <div className={styles.heroSummary}>
              {t('summary', { strong: planetName(strongest), weak: planetName(weakest), ratio: avgRatio.toFixed(2) })}
            </div>
            <div className={styles.heroProfile}>
              {t('profile', { name: t(`profileName.${shadbala.generatedProfile ?? 'balanced'}`) })}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.planetGrid}>
        {ORDER.map((id) => {
          const p = planets[id]
          if (!p) return null
          const on = active === id
          return (
            <button
              key={id}
              onClick={() => setActive(id)}
              className={cn(styles.planetBtn, on && styles.planetBtnOn)}
            >
              <div className={styles.planetTop}>
                <div className={styles.planetName}>{PLANET_SYMBOL[id]} {planetName(id)}</div>
                <div className={styles.planetBand} style={{ color: statusColor(p.ratio) }}>{labelOf(undefined, p.ratio)}</div>
              </div>
              <div className={styles.planetTotal} style={{ color: statusColor(p.ratio) }}>
                {p.total.toFixed(3)} R
              </div>
              <div className={styles.planetSh}>{toShash(p.total).toFixed(0)} Sh · {p.ratio.toFixed(3)}x</div>
            </button>
          )
        })}
      </div>

      <ClassicMetricCharts planets={planets} />

      <div className={cn('card', styles.cardPad)}>
        <div className={styles.matrixHead}>
          <div className="label-caps">
            {matrixView === 'worksheet' ? t('worksheetTitle') : t('rupasTitle')}
          </div>
          <div className={styles.seg}>
            {(['worksheet', 'rupas'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMatrixView(m)}
                className={cn(styles.segBtn, matrixView === m && styles.segBtnOn)}
              >
                {m === 'worksheet' ? t('fullWorksheet') : t('rupasSummary')}
              </button>
            ))}
          </div>
        </div>
        {matrixView === 'worksheet' ? (
          <PLWorksheet planets={planets} />
        ) : (
        <div className={styles.scrollX}>
          <table className={styles.table}>
            <thead>
              <tr className={styles.headRow}>
                <th className={styles.cellL}>{t('component')}</th>
                {ORDER.map((id) => (
                  <th key={id} className={styles.cellC}>{id}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPONENTS.map((c) => (
                <tr key={c.key as string} className={styles.rowLine}>
                  <td className={cn(styles.cellPad, styles.bold)}>{c.label}</td>
                  {ORDER.map((id) => <td key={`${c.key}-${id}`} className={styles.cellC}>{((planets[id]?.[c.key] as number) ?? 0).toFixed(3)}</td>)}
                </tr>
              ))}
              <tr className={styles.rowLine}>
                <td className={cn(styles.cellPad, styles.bold)}>{t('totalRupas')}</td>
                {ORDER.map((id) => <td key={`t-${id}`} className={cn(styles.cellC, styles.bold)} style={{ color: statusColor(planets[id]?.ratio ?? 0) }}>{(planets[id]?.total ?? 0).toFixed(3)}</td>)}
              </tr>
              <tr className={styles.rowLine}>
                <td className={cn(styles.cellPad, styles.bold)}>{t('totalSh')}</td>
                {ORDER.map((id) => <td key={`sh-${id}`} className={styles.cellC}>{(planets[id]?.totalShash ?? 0).toFixed(1)}</td>)}
              </tr>
              <tr className={styles.rowLine}>
                <td className={cn(styles.cellPad, styles.bold)}>{t('required')}</td>
                {ORDER.map((id) => <td key={`r-${id}`} className={styles.cellC}>{(planets[id]?.required ?? 0).toFixed(2)}</td>)}
              </tr>
              <tr className={styles.rowLine}>
                <td className={cn(styles.cellPad, styles.bold)}>{t('ratio')}</td>
                {ORDER.map((id) => <td key={`ra-${id}`} className={cn(styles.cellC, styles.bold)} style={{ color: statusColor(planets[id]?.ratio ?? 0) }}>{(planets[id]?.ratio ?? 0).toFixed(3)}x</td>)}
              </tr>
              <tr>
                <td className={cn(styles.cellPad, styles.bold)}>{t('band')}</td>
                {ORDER.map((id) => <td key={`b-${id}`} className={cn(styles.cellC, styles.bold)}>{labelOf(planets[id]?.qualityBand, planets[id]?.ratio ?? 0)}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
        )}
      </div>

      {!hideDetails && (
        <div className={cn('card', styles.cardPad)}>
          <div className={cn('label-caps', styles.capsSpaced)}>{t('rankings')}</div>
          <div className={styles.scrollX}>
            <table className={styles.table}>
              <thead>
                <tr className={styles.headRow}>
                  <th className={styles.cellL}>{t('rank')}</th>
                  <th className={styles.cellL}>{t('planet')}</th>
                  <th className={styles.cellR}>{t('totalR')}</th>
                  <th className={styles.cellR}>{t('totalSh')}</th>
                  <th className={styles.cellR}>{t('required')}</th>
                  <th className={styles.cellR}>{t('ratio')}</th>
                  <th className={styles.cellR}>{t('band')}</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((p, i) => (
                  <tr key={p.id} className={styles.rowLine}>
                    <td className={cn(styles.cellPad, styles.bold)}>#{i + 1}</td>
                    <td className={styles.cellPad}>{planetName(p.id)}</td>
                    <td className={cn(styles.cellR, styles.bold)}>{p.total.toFixed(3)}</td>
                    <td className={styles.cellR}>{p.totalShash.toFixed(1)}</td>
                    <td className={styles.cellR}>{p.required.toFixed(2)}</td>
                    <td className={cn(styles.cellR, styles.bold)} style={{ color: statusColor(p.ratio) }}>{p.ratio.toFixed(3)}x</td>
                    <td className={cn(styles.cellR, styles.bold)} style={{ color: statusColor(p.ratio) }}>{labelOf(p.qualityBand, p.ratio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showSthanaAnalysis ? (
        <SthanaBalaAnalysisPanel shadbala={shadbala} dashaNodes={dashaNodes} grahas={grahas} />
      ) : null}

      {showKalaAnalysis ? (
        <KalaBalaAnalysisPanel
          shadbala={shadbala}
          dashaNodes={dashaNodes}
          grahas={grahas}
          ascRashi={ascRashi}
        />
      ) : null}

      {showDigDrigChestaAnalysis ? (
        <DigDrigChestaAnalysisPanel
          shadbala={shadbala}
          dashaNodes={dashaNodes}
          grahas={grahas}
          ascRashi={ascRashi}
        />
      ) : null}
    </div>
  )
}
