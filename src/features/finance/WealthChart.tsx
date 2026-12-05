'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/finance/WealthChart.tsx
//  The sticky wealth chart: varga tabs (D1, D2, D9, D10, D11), lens
//  chips that colour the money houses, and a house drawer.
//  D1/D2/D9/D10 come from the chart; D11 from the reading.
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import type { ChartOutput, GrahaData, Rashi, UserPlan } from '@/types/astrology'
import type { FinanceReading } from '@/lib/readings/finance'
import { cn } from '@/lib/ui/cn'
import { BandBadge, FactorTable, useNames } from './financeUi'
import css from './FinanceDesk.module.css'

export type VargaTab = 'D1' | 'D2' | 'D9' | 'D10' | 'D11'
const VARGAS: VargaTab[] = ['D1', 'D2', 'D9', 'D10', 'D11']

export type LensId = 'dhana' | 'earning' | 'saving' | 'speculation' | 'debt' | 'jaimini' | 'lagnas'

const FIXED_LENS: Partial<Record<LensId, number[]>> = {
  dhana: [2, 5, 9, 11],
  earning: [2, 10, 11],
  saving: [2, 4],
  speculation: [5, 8],
  debt: [6, 8, 12],
}

const wrap = (h: number) => ((h - 1 + 120) % 12) + 1

/** Houses a lens lights; Jaimini and lagnas need the reading. Empty when the reading lacks them. */
export function lensHouses(lens: LensId, reading: FinanceReading | null): number[] {
  const fixed = FIXED_LENS[lens]
  if (fixed) return fixed
  if (lens === 'jaimini' && reading?.jaimini) {
    const al = reading.jaimini.alHouse
    return [al, wrap(al + 1), wrap(al + 10), wrap(al + 11)]
  }
  if (lens === 'lagnas' && reading?.lagnas) {
    return [...new Set(reading.lagnas.lagnas.map(l => l.house))]
  }
  return []
}

export function WealthChart({
  chart,
  reading,
  userPlan,
  lens,
  onLens,
  focus,
  onClearFocus,
}: {
  chart: ChartOutput
  reading: FinanceReading | null
  userPlan: UserPlan
  lens: LensId
  onLens: (l: LensId) => void
  /** Houses picked from a reading card; overrides the lens. */
  focus: number[] | null
  onClearFocus: () => void
}) {
  const t = useTranslations('finance.chart')
  const [varga, setVarga] = useState<VargaTab>('D1')
  const [house, setHouse] = useState<number | null>(null)

  const d11 = reading?.d11
  const { asc, grahas } = useMemo((): { asc: Rashi; grahas: GrahaData[] } => {
    const d1Asc = chart.lagnas.ascRashi as Rashi
    if (varga === 'D1') return { asc: d1Asc, grahas: chart.vargas?.D1 ?? chart.grahas }
    if (varga === 'D11') {
      if (!d11) return { asc: d1Asc, grahas: [] }
      const sign = new Map(d11.planets.map(p => [p.id as string, p.sign]))
      return {
        asc: d11.lagna,
        grahas: chart.grahas.filter(g => sign.has(g.id)).map(g => ({ ...g, rashi: sign.get(g.id)! })),
      }
    }
    return { asc: (chart.vargaLagnas?.[varga] ?? d1Asc) as Rashi, grahas: chart.vargas?.[varga] ?? [] }
  }, [chart, varga, d11])

  const lensList: LensId[] = reading?.full
    ? ['dhana', 'earning', 'saving', 'speculation', 'debt', 'jaimini', 'lagnas']
    : ['dhana', 'earning', 'saving', 'speculation', 'debt']
  const highlight = focus ?? lensHouses(lens, reading)

  return (
    <div className={css.chartCol}>
      <div className={css.chartCard}>
        <div className={css.tabs} role="tablist" aria-label={t('title')}>
          {VARGAS.map(v => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={varga === v}
              className={cn(css.tab, varga === v && css.tabOn)}
              onClick={() => setVarga(v)}
            >
              {t(`varga.${v}`)}
            </button>
          ))}
        </div>
        {grahas.length ? (
          <ChakraSelector
            ascRashi={asc}
            grahas={grahas}
            vargaName={varga}
            moonNakIndex={chart.panchang?.nakshatra?.index}
            arudhas={varga === 'D1' ? chart.arudhas : undefined}
            arudhasBphs={varga === 'D1' ? chart.arudhasBphs : undefined}
            lagnas={varga === 'D1' ? chart.lagnas : undefined}
            tithiNumber={chart.panchang?.tithi?.number}
            varaNumber={chart.panchang?.vara?.number}
            userPlan={userPlan}
            size={340}
            highlightHouses={highlight}
            interactive
            onHouseSelect={setHouse}
            defaultShowArudha={varga === 'D1' && lens === 'jaimini'}
          />
        ) : (
          <p className={css.muted}>{t('d11Missing')}</p>
        )}
        <div className={css.lensRow} role="group" aria-label={t('lensLabel')}>
          {lensList.map(l => (
            <button
              key={l}
              type="button"
              aria-pressed={!focus && lens === l}
              className={cn(css.chip, !focus && lens === l && css.chipOn)}
              onClick={() => { onClearFocus(); onLens(l) }}
            >
              {t(`lens.${l}`)}
            </button>
          ))}
        </div>
        {focus ? (
          <p className={css.focusNote}>
            {t('focus', { houses: focus.join(', ') })}{' '}
            <button type="button" className={css.linkBtn} onClick={onClearFocus}>{t('clearFocus')}</button>
          </p>
        ) : (
          <p className={css.muted}>{t('hint')}</p>
        )}
      </div>
      {house !== null && varga === 'D1' ? (
        <HouseDrawer chart={chart} reading={reading} house={house} onClose={() => setHouse(null)} />
      ) : null}
    </div>
  )
}

function HouseDrawer({
  chart,
  reading,
  house,
  onClose,
}: {
  chart: ChartOutput
  reading: FinanceReading | null
  house: number
  onClose: () => void
}) {
  const t = useTranslations('finance.drawer')
  const tRole = useTranslations('finance.role')
  const tDig = useTranslations('finance.dignity')
  const n = useNames()
  const h = reading?.houses.find(x => x.house === house)
  const sav = reading?.av?.savByHouse[house - 1] ?? h?.sav
  const kp = reading?.kp?.cusps.find(c => c.house === house)
  const occupants = chart.grahas.filter(g => ((g.rashi - chart.lagnas.ascRashi + 12) % 12) + 1 === house).map(g => g.id)

  return (
    <aside className={css.drawer} aria-label={t('title', { house })}>
      <header className={css.drawerHead}>
        <strong>{t('title', { house })}</strong>
        <button type="button" className={css.iconBtn} onClick={onClose} aria-label={t('close')}>
          <X size={16} aria-hidden />
        </button>
      </header>
      {h ? (
        <dl className={css.facts}>
          <dt>{t('role')}</dt><dd>{tRole(h.role)}</dd>
          <dt>{t('band')}</dt><dd><BandBadge band={h.band} /></dd>
          <dt>{t('lord')}</dt>
          <dd>
            {t('lordIn', { lord: n.g(h.lord), house: h.lordHouse })}
            {h.lordCombust ? `, ${t('combust')}` : ''}
            {h.lordRetro ? `, ${t('retro')}` : ''}
          </dd>
          <dt>{t('dignity')}</dt><dd>{tDig.has(h.lordDignity) ? tDig(h.lordDignity) : h.lordDignity}</dd>
          <dt>{t('occupants')}</dt><dd>{n.list(h.occupants, t('none'))}</dd>
          <dt>{t('aspects')}</dt><dd>{n.list(h.aspectedBy, t('none'))}</dd>
          <dt>{t('karakas')}</dt><dd>{n.list(h.karakas, t('none'))}</dd>
          {h.lordShadbala ? (
            <>
              <dt>{t('shadbala')}</dt>
              <dd>{t('rupas', { rupa: h.lordShadbala.rupa.toFixed(2), required: h.lordShadbala.required.toFixed(1) })}</dd>
            </>
          ) : null}
          {typeof sav === 'number' ? (<><dt>{t('sav')}</dt><dd>{sav}</dd></>) : null}
          {kp ? (<><dt>{t('kpSub')}</dt><dd>{n.g(kp.subLord)}</dd></>) : null}
        </dl>
      ) : (
        <>
          <p className={css.muted}>{t('notMoney')}</p>
          <dl className={css.facts}>
            <dt>{t('occupants')}</dt><dd>{n.list(occupants, t('none'))}</dd>
            {typeof sav === 'number' ? (<><dt>{t('sav')}</dt><dd>{sav}</dd></>) : null}
          </dl>
        </>
      )}
      {h && h.factors.length ? <FactorTable factors={h.factors} /> : null}
    </aside>
  )
}
