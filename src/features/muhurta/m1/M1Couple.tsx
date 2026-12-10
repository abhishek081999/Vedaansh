'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Couple.tsx
//  Bride and groom for the Chapter 6 marriage rules: each takes
//  the chart in the bar above or a saved chart, and a name varga
//  for matching. The chart above fills the side that matches its
//  gender until the user changes it.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react'
import dynamic from 'next/dynamic'
import type { ChartOutput } from '@/types/astrology'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { apiErrorMessage } from '@/lib/query/api'
import { VARGAS, type VargaId } from '@/lib/engine/muhurtaM1/matching'
import { coupleSide, type CoupleSide } from './chartParams'
import { useM1Text } from './useM1Text'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

const SavedChartSelector = dynamic(
  () => import('@/features/charts/SavedChartSelector').then(m => m.SavedChartSelector),
  { ssr: false },
)

export type Who = 'bride' | 'groom'
export type Couple = Record<Who, CoupleSide | null>
export type CoupleVargas = Record<Who, VargaId | null>

interface Props {
  /** The chart in the "For you" bar, if any. */
  chart: ChartOutput | null
  couple: Couple
  onCouple: (c: Couple) => void
  vargas: CoupleVargas
  onVargas: (v: CoupleVargas) => void
  /** 'service' labels the sides master and servant and drops the name varga. */
  roles?: 'couple' | 'service'
}

/** Default couple: the chart above goes to the side of its gender. */
export function coupleFromChart(chart: ChartOutput | null): Couple {
  const side = chart ? coupleSide(chart) : null
  if (!side || !chart) return { bride: null, groom: null }
  return chart.meta.gender === 'female' ? { bride: side, groom: null } : { bride: null, groom: side }
}

export function M1Couple({ chart, couple, onCouple, vargas, onVargas, roles = 'couple' }: Props) {
  const x = useM1Text()
  const fetchChart = useFetchCalculatedChart()
  const [picking, setPicking] = useState<Who | null>(null)
  const [loading, setLoading] = useState<Who | null>(null)
  const [error, setError] = useState<string | null>(null)
  const above = chart ? coupleSide(chart) : null

  const pickSaved = async (saved: {
    name: string; birthDate: string; birthTime: string; birthPlace: string
    latitude: number; longitude: number; timezone: string
  }) => {
    const who = picking
    setPicking(null)
    if (!who) return
    setLoading(who)
    setError(null)
    try {
      const data = await fetchChart({
        name: saved.name, birthDate: saved.birthDate, birthTime: saved.birthTime, birthPlace: saved.birthPlace,
        latitude: saved.latitude, longitude: saved.longitude, timezone: saved.timezone,
      })
      const side = coupleSide(data)
      if (side) onCouple({ ...couple, [who]: side })
    } catch (e) {
      setError(apiErrorMessage(e, x.t('couple.loadFailed')))
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className={css.couple}>
      {(['bride', 'groom'] as const).map(who => {
        const side = couple[who]
        return (
          <div key={who} className={css.coupleSide}>
            <span className={css.label}>{x.t(`couple.${roles === 'service' ? (who === 'bride' ? 'master' : 'servant') : who}`)}</span>
            <div className={css.coupleName}>
              {loading === who ? x.t('couple.loading') : side
                ? x.t('couple.chart', { name: side.name || x.t('couple.untitled'), sign: x.lists.sign[Math.floor(side.moonLon / 30)] })
                : x.t('couple.none')}
            </div>
            <div className={css.coupleBtns}>
              {above && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => onCouple({ ...couple, [who]: above })}>
                  {x.t('couple.useAbove')}
                </button>
              )}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPicking(who)} disabled={loading != null}>
                {x.t('couple.pickSaved')}
              </button>
              {side && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => onCouple({ ...couple, [who]: null })}>
                  {x.t('couple.clear')}
                </button>
              )}
            </div>
            {roles === 'couple' && <label className={cn(css.field, css.coupleVarga)}>
              <span className={css.label}>{x.t('couple.varga')}</span>
              <select className="input" value={vargas[who] ?? ''}
                onChange={e => onVargas({ ...vargas, [who]: (e.target.value || null) as VargaId | null })}>
                <option value="">{x.t('controls.notSet')}</option>
                {VARGAS.map(v => <option key={v} value={v}>{x.t(`names.varga.${v}`)}</option>)}
              </select>
            </label>}
          </div>
        )
      })}
      {error && <p className={css.error} role="alert">{error}</p>}
      {picking && <SavedChartSelector onSelect={pickSaved} onClose={() => setPicking(null)} />}
    </div>
  )
}
