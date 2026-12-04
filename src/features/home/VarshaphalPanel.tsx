// ─────────────────────────────────────────────────────────────
//  src/features/home/VarshaphalPanel.tsx
//  Solar Return (Varshaphal) chart viewer
//  Redesigned as a full-page workspace
// ─────────────────────────────────────────────────────────────
'use client'

import { apiFetch } from '@/lib/query/api'
import { useState, useCallback } from 'react'
import { cn } from '@/lib/ui/cn'
import type { ChartOutput, GrahaData, Rashi } from '@/types/astrology'
import { VargaSwitcher } from '@/features/chakra/VargaSwitcher'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { ExportPdfButton } from '@/features/charts/ExportPdfButton'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { tajikaYogaText, type TajikaYoga } from '@/lib/engine/tajika'
import css from './VarshaphalPanel.module.css'

interface VarshaphalPanelProps {
  natalChart: ChartOutput
}

export function VarshaphalPanel({ natalChart }: VarshaphalPanelProps) {
  const birthYear  = parseInt(natalChart.meta.birthDate.slice(0, 4))
  const thisYear   = new Date().getFullYear()
  const t = useTranslations('chartTools.varshaphal')
  const { lang, hi } = useLang()
  const rashiName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const grahaName = (id: GrahaData['id']) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id]) ?? id

  const [year,     setYear]     = useState(thisYear)
  const [loading,  setLoading]  = useState(false)
  const [result,   setResult]   = useState<{ 
    chart: ChartOutput; 
    meta: { 
      returnDateUTC: string; 
      returnYear: number; 
      natalSunSidereal: number; 
      munthaRashi: number; 
      tajikaYogas: TajikaYoga[];
      completedAge: number;
    } 
  } | null>(null)
  const [error,    setError]    = useState<string | null>(null)

  // Get natal Sun sidereal longitude
  const natalSun = natalChart.grahas.find((g: GrahaData) => g.id === 'Su')

  const calculate = useCallback(async () => {
    if (!natalSun) return
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const json = await apiFetch<{
        chart: ChartOutput
        meta: {
          returnDateUTC: string
          returnYear: number
          natalSunSidereal: number
          munthaRashi: number
          tajikaYogas: TajikaYoga[]
          completedAge: number
        }
      }>('/api/chart/varshaphal', {
        method: 'POST',
        json: {
          natalSunSidereal: natalSun.totalDegree,
          returnYear:       year,
          latitude:         natalChart.meta.latitude,
          longitude:        natalChart.meta.longitude,
          timezone:         natalChart.meta.timezone,
          birthPlace:       natalChart.meta.birthPlace,
          settings:         natalChart.meta.settings,
          natalName:        natalChart.meta.name,
          birthDate:        natalChart.meta.birthDate,
          natalAscRashi:    natalChart.lagnas.ascRashi,
        },
      })
      setResult(json)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t('failed'))
    } finally {
      setLoading(false)
    }
  }, [year, natalSun, natalChart, t])

  const years = Array.from({ length: 15 }, (_, i) => thisYear - 5 + i)
    .filter(y => y >= birthYear)

  return (
    <div className={css.root}>

      {/* ── Feature Header ── */}
      <div className={css.header}>
        <div className={css.emblem}></div>
        <div className={css.headText}>
          <div className={css.title}>
            {t('title')} <span className={css.titleYear}>{year}</span>
          </div>
          <div className={css.intro}>
            {t('intro')}
            {natalSun && (
              <span className={css.natalSun}>
                · {t('natalSun', { deg: natalSun.totalDegree.toFixed(3) })}
              </span>
            )}
          </div>
        </div>

        {/* Quick Year Selector */}
        <div className={css.yearCol}>
          <div className={cn('label-caps', css.yearLabel)}>{t('selectYear')}</div>
          <div className={css.years}>
            {years.map(y => (
              <button key={y} onClick={() => { setYear(y); if (result?.meta.returnYear !== y) setResult(null) }} className={cn(css.year, year === y && css.yearOn)}>
                {y}
                {y === thisYear && <span className={css.yearDot}>•</span>}
              </button>
            ))}
          </div>
          <button
            onClick={calculate}
            disabled={loading || !natalSun}
            className={cn('btn btn-primary btn-sm', css.castSm)}
          >
            {loading ? (
               <><span className={cn('spin-loader', css.spinner)} /> {t('calculating')}</>
            ) : t('cast', { year })}
          </button>
        </div>
      </div>

      {error && (
        <div className={css.error}>
          {error}
        </div>
      )}

      {/* ── Results Content ── */}
      {result ? (
        <div className={cn('fade-up', css.result)}>

          {/* LEFT: The Charts (Main focus) */}
          <div className={css.chartsCol}>
             <div className={cn('card', css.pad125)}>
                <div className={css.chartHead}>
                   <div className={css.chartOf}>
                      {t('chartOf', { name: result.chart.meta.name })}
                   </div>
                    <div className={css.chartTools}>
                       <div className={css.badge}>
                          {t('returnBadge', { year })}
                       </div>
                       <ExportPdfButton chart={result.chart} compact style={{ height: 24, padding: '0 8px' }} />
                    </div>
                </div>
                <VargaSwitcher
                  vargas={result.chart.vargas}
                  vargaLagnas={result.chart.vargaLagnas ?? {}}
                  ascRashi={result.chart.lagnas.ascRashi}
                  lagnas={result.chart.lagnas}
                  arudhas={result.chart.arudhas}
                  userPlan="free"
                  moonNakIndex={result.chart.grahas.find((g: GrahaData) => g.id === 'Mo')?.nakshatraIndex ?? 0}
                />
             </div>
          </div>

          {/* RIGHT: Analysis & Diagnostics */}
          <div className={css.sideCol}>

             {/* Tajika Analysis (Muntha & Yogas) */}
             <div className={cn('card', css.pad125)}>
                <div className={css.tajikaHead}>
                  <span className={css.tajikaIcon}></span>
                  <div className={cn('label-caps', css.tajikaTitle)}>{t('tajika')}</div>
                </div>

                <div className={css.tajikaBody}>
                  {/* Muntha */}
                  <div className={css.muntha}>
                    <div className={css.munthaHead}>
                      <div>
                        <div className={css.munthaLabel}>{t('muntha')}</div>
                        <div className={css.munthaSign}>
                          {rashiName(result.meta.munthaRashi as Rashi)}
                          <span className={css.munthaAge}>{t('age', { age: result.meta.completedAge })}</span>
                        </div>
                      </div>
                      <div className={css.munthaHouse}>
                        {((result.meta.munthaRashi - result.chart.lagnas.ascRashi + 12) % 12) + 1}
                      </div>
                    </div>
                    <div className={css.munthaText}>
                      {t.rich('munthaHouse', { n: ((result.meta.munthaRashi - result.chart.lagnas.ascRashi + 12) % 12) + 1, b: (c) => <strong>{c}</strong> })}
                    </div>
                  </div>

                  {/* Tajika Yogas */}
                  <div>
                    <div className={cn('label-caps', css.yogasLabel)}>{t('yogas')}</div>
                    <div className={css.yogas}>
                      {result.meta.tajikaYogas.length > 0 ? result.meta.tajikaYogas.map((yoga, i) => { const yt = tajikaYogaText(yoga, lang); return (
                        <div key={i} className={cn(css.yoga, yoga.type === 'auspicious' && css.yogaGood)}>
                          <div className={css.yogaHead}>
                            <span className={css.yogaName}>{yt.name}</span>
                            <span className={css.yogaType}>
                              {yt.typeLabel}
                            </span>
                          </div>
                          <div className={css.yogaText}>
                            {yt.aspecting} {yt.description}
                          </div>
                        </div>
                      ) }) : (
                        <div className={css.noYogas}>
                          {t('noYogas')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
             </div>

             {/* Planet Positions Table */}
             <div className={cn('card', css.pad1)}>
                <div className={cn('label-caps', css.planetsLabel)}>{t('planets')}</div>
                <div className={css.planets}>
                   {result.chart.grahas.slice(0, 11).map(g => (
                      <div key={g.id} className={css.planet}>
                         <div className={css.planetSide}>
                            <span className={css.planetId}>{g.id}</span>
                            <span className={css.planetName}>{grahaName(g.id)}</span>
                         </div>
                         <div className={css.planetSide}>
                            <span className={css.planetDeg}>
                               {g.totalDegree.toFixed(2)}°
                               {g.isRetro && <span className={css.retro}>℞</span>}
                            </span>
                         </div>
                      </div>
                   ))}
                </div>
             </div>

             <div className={css.footnote}>
                {t('footnote', { ayanamsha: natalChart.meta.settings.ayanamsha })}
             </div>

          </div>
        </div>
      ) : (
        /* Empty State -> with Natal Reference */
        <div className={css.empty}>
           <div className={cn('card fade-up', css.prompt)}>
              <div className={css.promptTitle}>
                 {t.rich('generate', { year, b: (c) => <strong>{c}</strong> })}
              </div>
              <p className={css.promptText}>
                 {t('compare', { year })}
              </p>
              <button
                onClick={calculate}
                className={cn('btn btn-primary btn-lg', css.castLg)}
              >
                 {t('cast', { year })}
              </button>
           </div>

           <div className={cn('card fade-up', css.natal)}>
              <div className={cn('label-caps', css.natalLabel)}>{t('natalRef')}</div>
              <ChakraSelector
                 ascRashi={natalChart.lagnas.ascRashi}
                 grahas={natalChart.vargas?.D1 ?? natalChart.grahas}
                 moonNakIndex={natalChart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex ?? 0}
                 arudhas={natalChart.arudhas}
                 tithiNumber={natalChart.panchang.tithi.number}
                 varaNumber={natalChart.panchang.vara.number}
                 showCharaDrishtiControls
                 defaultStyle="north"
                 size={250}
              />
              <div className={css.natalLagna}>
                 {t('natalLagna', { name: natalChart.meta.name, rashi: rashiName(natalChart.lagnas.ascRashi) })}
              </div>
           </div>
        </div>
      )}
    </div>
  )
}
