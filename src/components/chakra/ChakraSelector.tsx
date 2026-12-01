// ─────────────────────────────────────────────────────────────
//  src/components/chakra/ChakraSelector.tsx
//  Unified chart container — style picker + config toggles
//  Supports all 4 Kala-tier styles:
//    North Indian  |  South Indian  |  Sarvatobhadra
// ─────────────────────────────────────────────────────────────
'use client'

import { useRouter } from '@/i18n/navigation'
import React, { useState, useEffect, useMemo } from 'react'
import { interactiveTransition } from '@/lib/ui/transitions'
import { SouthIndianChakra }     from './SouthIndianChakra'
import { NorthIndianChakra }     from './NorthIndianChakra'
import { SarvatobhadraChakra }   from './SarvatobhadraChakra'
import { CircleChakra }          from './CircleChakra'

import type { GrahaData, Rashi, ChartStyle, ArudhaData, LagnaData } from '@/types/astrology'
import { buildArudhaBundle, pickArudhaSet } from '@/lib/engine/arudhas'
import { getVargaPosition } from '@/lib/engine/vargas'
import { getNakshatra } from '@/lib/engine/nakshatra'
import { useAppLayout } from '@/components/providers/LayoutProvider'
import { useChartStyleOptional } from '@/components/providers/ChartStyleProvider'
import { useTranslations } from 'next-intl'

function getSignType(r: Rashi): 'Movable' | 'Fixed' | 'Dual' {
  if ([1, 4, 7, 10].includes(r)) return 'Movable'
  if ([2, 5, 8, 11].includes(r)) return 'Fixed'
  return 'Dual'
}

function getRashiDrishtiSigns(r: Rashi): Rashi[] {
  const type = getSignType(r)
  if (type === 'Movable') {
    return [2, 5, 8, 11].filter(
      f => f !== (r === 1 ? 2 : r === 4 ? 5 : r === 7 ? 8 : 11),
    ) as Rashi[]
  }
  if (type === 'Fixed') {
    return [1, 4, 7, 10].filter(
      m => m !== (r === 2 ? 1 : r === 5 ? 4 : r === 8 ? 7 : 10),
    ) as Rashi[]
  }
  return [3, 6, 9, 12].filter(d => d !== r) as Rashi[]
}

// ── Props ─────────────────────────────────────────────────────

interface ChakraSelectorProps {
  ascRashi:     Rashi
  grahas:       GrahaData[]
  // Panchang data — needed for Sarvatobhadra
  moonNakIndex?: number    // 0–26
  arudhas?:     ArudhaData  // for Arudha overlay (raw, default)
  arudhasBphs?: ArudhaData  // BPHS exception-corrected arudhas
  transitGrahas?: GrahaData[]  // transit planet overlay
  comparisonGrahas?: GrahaData[] // partner chart overlay
  tithiNumber?:  number    // 1–30
  varaNumber?:   number    // 0=Sun … 6=Sat
  lagnas?:       LagnaData
  vargaName?:    string
  defaultStyle?: ChartStyle
  size?:         number
  userPlan?:     'free' | 'gold' | 'platinum'
  highlightHouses?: number[]
  headerControls?: React.ReactNode
  showSettingsOverride?: boolean
  onToggleSettings?: () => void
  hideInternalSettingsToggle?: boolean
  /** Float the settings panel over the chart instead of pushing it down (fixed-height cards). */
  settingsOverlay?: boolean
  /** North style only: width / height of the chart (1 = square). */
  aspect?: number
  interactive?: boolean
  onHouseSelect?: (house: number) => void
  showCharaDrishtiControls?: boolean
  /** Initial lagna source for house numbering (natal | chandra | surya | arudha | h1–h12) */
  initialLagnaSource?: string
  /** Show Arudha pada labels on chart by default */
  defaultShowArudha?: boolean
}

// ── Style definitions ─────────────────────────────────────────

const STYLES: { id: ChartStyle; label: string; shortLabel: string; description: string; tier?: string }[] = [
  { id: 'north',         label: 'North Indian',  shortLabel: 'North',   description: 'Houses fixed, signs rotate' },
  { id: 'south',         label: 'South Indian',  shortLabel: 'South',   description: 'Signs fixed, houses rotate' },
  { id: 'sarvatobhadra', label: 'Sarvatobhadra', shortLabel: 'SBC',     description: '9×9 nakshatra wheel' },
  { id: 'circle',        label: 'Circle Wheel',  shortLabel: 'Circle',  description: '12 equal slices, ascendant at 9 o\'clock' },

]



// ── Component ─────────────────────────────────────────────────

export function ChakraSelector({
  ascRashi,
  grahas,
  lagnas,
  moonNakIndex = 0,
  arudhas,
  arudhasBphs,
  tithiNumber  = 1,
  varaNumber   = 0,
  defaultStyle = 'north',
  size         = 560,
  userPlan     = 'free',
  transitGrahas = [],
  comparisonGrahas = [],
  vargaName = 'D1',
  highlightHouses = [],
  headerControls,
  showSettingsOverride,
  onToggleSettings,
  hideInternalSettingsToggle = false,
  settingsOverlay = false,
  aspect,
  interactive = false,
  onHouseSelect,
  showCharaDrishtiControls = false,
  initialLagnaSource = 'natal',
  defaultShowArudha = false,
}: ChakraSelectorProps) {
  const router = useRouter()
  const t = useTranslations('chart.chakra')
  const VALID_STYLES: ChartStyle[] = ['north','south','sarvatobhadra','circle']
  // Global chart-style store — changing style in any chart applies everywhere.
  // Falls back to local state when rendered outside the provider.
  const globalStyle = useChartStyleOptional()
  const [localStyle, setLocalStyle] = useState<ChartStyle>(
    VALID_STYLES.includes(defaultStyle as ChartStyle) ? defaultStyle as ChartStyle : 'north'
  )
  const style: ChartStyle = globalStyle ? globalStyle.chartStyle : localStyle
  const setStyle = globalStyle ? globalStyle.setChartStyle : setLocalStyle
  const [showDegrees,   setShowDegrees]   = useState(false)
  const [showNakshatra, setShowNakshatra] = useState(false)
  const [showKaraka,    setShowKaraka]    = useState(false)
  const [showArudha,    setShowArudha]    = useState(defaultShowArudha)
  const [arudhaBphsMode, setArudhaBphsMode] = useState(false)
  const [showTithi,     setShowTithi]     = useState(true)
  const [showVara,      setShowVara]      = useState(true)
  const [onlyNine,      setOnlyNine]      = useState(true)
  const [showNatal,     setShowNatal]     = useState(true)
  const [showTooltip,   setShowTooltip]   = useState(false)

  // Desktop defaults: chart 1.20, base 1.10, planets 1.20
  const [fontScale,     setFontScale]     = useState(1.10)
  const [planetScale,   setPlanetScale]   = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 1024 ? 1.15 : 1.20
  )
  const [arudhaScale,   setArudhaScale]   = useState(1.20)
  const [infoScale,     setInfoScale]     = useState(0.92)
  const [chartScale,    setChartScale]    = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 1024 ? 1.0 : 1.20
  )

  const [lagnaSource,   setLagnaSource]   = useState(initialLagnaSource)
  const [enableCharaDrishti, setEnableCharaDrishti] = useState(false)
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null)

  useEffect(() => {
    setLagnaSource(initialLagnaSource)
  }, [initialLagnaSource])

  const [showSettings,  setShowSettings]  = useState(false)
  const [showLegend,    setShowLegend]    = useState(true)
  const resolvedShowSettings = showSettingsOverride ?? showSettings
  const handleSettingsToggle = onToggleSettings ?? (() => setShowSettings(!showSettings))

  const { isSidenavOpen } = useAppLayout()

  // Mobile / tablet: chart = base size, planets slightly enlarged; base scale stays 1.05
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 1024) {
        setChartScale(1.0)
        setPlanetScale(1.15)
        setFontScale(1.05)
        if (window.innerWidth < 640) {
          setInfoScale(1.08)
          setArudhaScale(1.32)
        } else {
          setInfoScale(1.02)
          setArudhaScale(1.26)
        }
      }
    }
  }, [])

  // Keep desktop chart-size default fixed at 1.20
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setChartScale(1.20)
    }
  }, [isSidenavOpen])

  const isSBC = style === 'sarvatobhadra'

  const effectiveArudhas = useMemo(() => {
    if (!arudhas) return undefined
    const bphsSet = arudhasBphs ?? buildArudhaBundle(
      ascRashi,
      grahas.map((g) => ({ id: g.id, rashi: g.rashi })),
    ).bphs
    return pickArudhaSet(arudhas, bphsSet, arudhaBphsMode)
  }, [arudhas, arudhasBphs, arudhaBphsMode, ascRashi, grahas])

  const displayGrahas = onlyNine 
    ? grahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id))
    : grahas

  // ── Calculate Divisional Lagna ────────────────────────────────
  // If the ascRashi doesn't match natal, we are in a varga chart.
  // We should derive the correct divisional degree for the AS label.
  const displayLagnas = React.useMemo(() => {
    if (!lagnas) return undefined
    if (lagnas.ascRashi === ascRashi && grahas.length > 0 && grahas[0].id === 'Su' && !('D9' in (grahas as any))) {
      // Very likely D1/Natal
      return lagnas
    }
    
    // If we have a vargaName and natal lagnas, project the ascendant
    if (vargaName && vargaName !== 'D1') {
      try {
        const vPos = getVargaPosition(lagnas.ascDegree, vargaName as any)
        const vNak = getNakshatra(vPos.totalDegree)
        return {
          ...lagnas,
          ascRashi: vPos.rashi as Rashi,
          ascDegreeInRashi: vPos.degree,
          // Re-calculate nakshatra for divisional lagna
          cusps: lagnas.cusps.map(c => getVargaPosition(c, vargaName as any).totalDegree)
        }
      } catch (e) {
        return lagnas
      }
    }
    
    return lagnas
  }, [lagnas, ascRashi, grahas, vargaName])

  // ── Project Comparison Grahas to correct Varga ──────────────────
  const displayComparison = React.useMemo(() => {
    if (!comparisonGrahas.length || vargaName === 'D1') return comparisonGrahas
    return comparisonGrahas
  }, [comparisonGrahas, vargaName])

  // ── Calculate Effective Ascendant Rashi ────────────────────────
  const effectiveAscRashi = React.useMemo(() => {
    if (lagnaSource === 'natal') return ascRashi
    if (lagnaSource === 'chandra') {
      const mo = grahas.find(g => g.id === 'Mo')
      return (mo?.rashi || ascRashi) as Rashi
    }
    if (lagnaSource === 'surya') {
      const su = grahas.find(g => g.id === 'Su')
      return (su?.rashi || ascRashi) as Rashi
    }
    if (lagnaSource === 'arudha') {
      return (effectiveArudhas?.AL || ascRashi) as Rashi
    }
    if (lagnaSource.startsWith('h')) {
      const hNum = parseInt(lagnaSource.substring(1))
      if (isNaN(hNum)) return ascRashi
      // hNum is 1-12. h1 is Natal Lagna.
      return (((ascRashi - 1 + hNum - 1) % 12) + 1) as Rashi
    }
    return ascRashi
  }, [ascRashi, lagnaSource, grahas, effectiveArudhas])

  const charaHighlightHouses = useMemo(() => {
    if (!showCharaDrishtiControls || !enableCharaDrishti || !selectedHouse) return []
    const sourceSign = (((effectiveAscRashi - 1) + (selectedHouse - 1)) % 12) + 1 as Rashi
    const targetSigns = getRashiDrishtiSigns(sourceSign)
    const targetHouses = targetSigns.map((sign) => ((sign - effectiveAscRashi + 12) % 12) + 1)
    return [selectedHouse, ...targetHouses]
  }, [showCharaDrishtiControls, enableCharaDrishti, selectedHouse, effectiveAscRashi])

  const mergedHighlightHouses = useMemo(
    () => {
      if (showCharaDrishtiControls && enableCharaDrishti) {
        return Array.from(new Set(charaHighlightHouses))
      }
      return Array.from(new Set(highlightHouses ?? []))
    },
    [showCharaDrishtiControls, enableCharaDrishti, highlightHouses, charaHighlightHouses],
  )

  const isInteractive = interactive || (showCharaDrishtiControls && enableCharaDrishti)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', width: '100%', position: settingsOverlay ? 'relative' : undefined }}>

      {/* ── Settings Toggle ────────────────────────────────── */}
      {!hideInternalSettingsToggle && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem', flexWrap: 'nowrap' }}>
          {headerControls}
          <button
            onClick={handleSettingsToggle}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.4rem',
              whiteSpace: 'nowrap',
              padding: '0.4rem 0.75rem', fontSize: '0.75rem',
              borderRadius: '6px', border: '1px solid var(--border-soft)',
              background: resolvedShowSettings ? 'var(--gold-faint)' : 'transparent',
              color: resolvedShowSettings ? 'var(--gold)' : 'var(--text-muted)',
              cursor: 'pointer', transition: interactiveTransition('0.2s'),
              boxShadow: 'var(--shadow-sm)',
              fontFamily: 'var(--font-chart-planets)',
              letterSpacing: 0,
            }}
          >
            <SettingsIcon />
            <span>{resolvedShowSettings ? t('hide') : t('settings')}</span>
          </button>
        </div>
      )}

      {resolvedShowSettings && (
        <div className="fade-in" style={{
          display: 'flex', flexDirection: 'column', gap: '0.6rem',
          padding: '0.5rem 0.6rem', background: 'var(--surface-2)', 
          borderRadius: '6px', border: '1px solid var(--border-soft)',
          marginBottom: '0.3rem',
          ...(settingsOverlay ? {
            position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20,
            maxHeight: '100%', overflowY: 'auto', marginBottom: 0,
            background: 'var(--surface-1)', boxShadow: 'var(--shadow-lg, 0 8px 24px rgba(0,0,0,0.18))',
          } : {}),
        }}>
          
          {/* Style switcher */}
          <div style={{ display: 'flex', gap: '0.375rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 600, marginRight: '0.5rem' }}>{t('style')}</span>
            {STYLES.map((s) => {
              const active = style === s.id
              const locked = s.tier === 'gold' && userPlan === 'free'
              return (
                <button
                  key={s.id}
                  onClick={() => locked ? router.push('/pricing') : setStyle(s.id as ChartStyle)}
                  title={locked ? t('requiresGold', { style: t(`styles.${s.id}.label`) }) : t(`styles.${s.id}.description`)}
                  style={{
                    padding: '0.35rem 0.75rem', fontSize: '0.75rem',
                    fontFamily: 'var(--font-chart-planets)', letterSpacing: 0,
                    cursor: 'pointer', border: '1px solid', borderRadius: '4px',
                    transition: interactiveTransition('0.15s'), display: 'inline-flex', alignItems: 'center', gap: '0.2rem',
                    opacity: locked ? 0.55 : 1,
                    background: active ? 'var(--gold-faint)' : 'transparent',
                    borderColor: active ? 'var(--gold)' : locked ? 'var(--border-soft)' : 'var(--border)',
                    color: active ? 'var(--gold)' : 'var(--text-muted)',
                  }}
                >
                  {locked && <span style={{ fontSize: '0.6rem' }}></span>}
                  {t(`styles.${s.id}.label`)}
                </button>
              )
            })}
          </div>

          <div style={{ height: '1px', background: 'var(--border-soft)' }} />

          {/* Config toggles */}
          <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 600, marginRight: '0.25rem' }}>{t('display')}</span>
            {!isSBC && (
              <>
                <Toggle label={t('toggles.nine')}   value={onlyNine}   onChange={setOnlyNine} />
                <Toggle label={t('toggles.degrees')}   value={showDegrees}   onChange={setShowDegrees} />
                <Toggle label={t('toggles.nakshatra')} value={showNakshatra} onChange={setShowNakshatra} />
                {userPlan !== 'free' && (
                  <Toggle label={t('toggles.karaka')} value={showKaraka} onChange={setShowKaraka} />
                )}
                {arudhas && (
                  <>
                    <Toggle label={t('toggles.arudha')} value={showArudha} onChange={setShowArudha} />
                    {showArudha && (
                      <Toggle
                        label={t('toggles.bphs')}
                        value={arudhaBphsMode}
                        onChange={setArudhaBphsMode}
                        hint={t('toggles.bphsHint')}
                      />
                    )}
                  </>
                )}
                {transitGrahas.length > 0 && (
                  <Toggle label={t('toggles.natal')} value={showNatal} onChange={setShowNatal} />
                )}
                <Toggle label={t('toggles.tooltip')} value={showTooltip} onChange={setShowTooltip} />
                {showCharaDrishtiControls && (
                  <>
                    <Toggle label={t('toggles.chara')} value={enableCharaDrishti} onChange={setEnableCharaDrishti} />
                    {enableCharaDrishti && (
                      <button
                        type="button"
                        onClick={() => setSelectedHouse(null)}
                        style={{
                          padding: '0.3rem 0.65rem',
                          fontSize: '0.78rem',
                          borderRadius: '4px',
                          border: '1px solid var(--border-soft)',
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                        }}
                      >
                        {t('clearHouse')}
                      </button>
                    )}
                  </>
                )}
              </>
            )}
            {isSBC && (
              <>
                <Toggle label={t('toggles.tithi')}  value={showTithi} onChange={setShowTithi} />
                <Toggle label={t('toggles.vara')}   value={showVara}  onChange={setShowVara} />
                <Toggle label={t('toggles.legend')} value={showLegend} onChange={setShowLegend} />
              </>
            )}
          </div>

          {!isSBC && (
            <>
              <div style={{ height: '1px', background: 'var(--border-soft)' }} />
              {/* Lagna Source Selector */}
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ 
                  display: 'flex', alignItems: 'center', gap: '0.4rem', 
                  color: 'var(--gold)', fontWeight: 600, letterSpacing: 0, fontSize: '0.72rem'
                }}>
                  {t('lagnaSource')}
                </div>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {[
                    { id: 'natal',   label: 'Natal' },
                    { id: 'chandra', label: 'Moon' },
                    { id: 'surya',   label: 'Sun' },
                    { id: 'arudha',  label: 'AL' },
                  ].map(ls => {
                    const active = lagnaSource === ls.id
                    return (
                      <button
                        key={ls.id} onClick={() => setLagnaSource(ls.id)}
                        style={{
                          padding: '0.3rem 0.75rem', fontSize: '0.72rem',
                          borderRadius: '4px', border: '1px solid', cursor: 'pointer',
                          fontFamily: 'var(--font-chart-planets)',
                          background: active ? 'var(--gold-faint)' : 'transparent',
                          borderColor: active ? 'var(--gold)' : 'var(--border-soft)',
                          color: active ? 'var(--gold)' : 'var(--text-muted)',
                        }}
                      >
                        {t(`sources.${ls.id}`)}
                      </button>
                    )
                  })}
                </div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>{t('house')}</span>
                <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {Array.from({length: 12}).map((_, i) => {
                    const id = `h${i+1}`
                    const active = lagnaSource === id
                    return (
                      <button
                        key={id} onClick={() => setLagnaSource(id)}
                        style={{
                          width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '0.7rem', borderRadius: '4px', border: '1px solid', cursor: 'pointer',
                          fontFamily: 'var(--font-mono)',
                          background: active ? 'var(--gold-faint)' : 'transparent',
                          borderColor: active ? 'var(--gold)' : 'var(--border-soft)',
                          color: active ? 'var(--gold)' : 'var(--text-muted)',
                          fontWeight: active ? 700 : 400
                        }}
                      >
                        {i+1}
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          <div style={{ height: '1px', background: 'var(--border-soft)' }} />
          {/* Advanced Typography Scales */}
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 600 }}>{t('typography')}</span>
            <ScaleSlider label={t('scales.chart')} value={chartScale} onChange={setChartScale} />
            <ScaleSlider label={t('scales.base')} value={fontScale} onChange={setFontScale} />
            <ScaleSlider label={t('scales.planets')} value={planetScale} onChange={setPlanetScale} />
            <ScaleSlider label={t('scales.details')} value={infoScale} onChange={setInfoScale} />
            <ScaleSlider label={t('scales.arudha')} value={arudhaScale} onChange={setArudhaScale} />
          </div>
        </div>
      )}

      {/* ── Chart ─────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'center', width: '100%', overflow: 'hidden' }}>
        {style === 'south' && (
          <SouthIndianChakra
            ascRashi={effectiveAscRashi}
            grahas={showNatal ? displayGrahas : []}
            arudhas={effectiveArudhas}
            transitGrahas={transitGrahas}
            comparisonGrahas={displayComparison}
            showArudha={showArudha}
            size={Math.round(size * chartScale)}
            showDegrees={showDegrees}
            showNakshatra={showNakshatra}
            showKaraka={showKaraka}
            fontScale={fontScale}
            planetScale={planetScale}
            infoScale={infoScale}
            arudhaScale={arudhaScale}
            lagnas={displayLagnas}
            highlightHouses={mergedHighlightHouses}
            showTooltip={showTooltip}
            interactive={isInteractive}
            onCellClick={(rashi) => {
              const house = ((rashi - effectiveAscRashi + 12) % 12) + 1
              if (showCharaDrishtiControls && enableCharaDrishti) setSelectedHouse(house)
              onHouseSelect?.(house)
            }}
          />
        )}
        {style === 'north' && (
          <NorthIndianChakra
            aspect={aspect}
            ascRashi={effectiveAscRashi}
            grahas={showNatal ? displayGrahas : []}
            arudhas={showArudha ? effectiveArudhas : undefined}
            transitGrahas={transitGrahas}
            comparisonGrahas={displayComparison}
            size={Math.round(size * chartScale)}
            showDegrees={showDegrees}
            showNakshatra={showNakshatra}
            showKaraka={showKaraka}
            fontScale={fontScale}
            planetScale={planetScale}
            infoScale={infoScale}
            arudhaScale={arudhaScale}
            lagnas={displayLagnas}
            highlightHouses={mergedHighlightHouses}
            showTooltip={showTooltip}
            interactive={isInteractive}
            onHouseClick={(house) => {
              if (showCharaDrishtiControls && enableCharaDrishti) setSelectedHouse(house)
              onHouseSelect?.(house)
            }}
          />
        )}
        {style === 'sarvatobhadra' && (
          <SarvatobhadraChakra
            grahas={showNatal ? displayGrahas : []}
            moonNakIndex={moonNakIndex}
            tithiNumber={tithiNumber}
            varaNumber={varaNumber}
            size={Math.round(size * chartScale)}
            showTithi={showTithi}
            showVara={showVara}
            fontScale={fontScale}
          />
        )}

        {style === 'circle' && (
          <CircleChakra
            ascRashi={effectiveAscRashi} grahas={showNatal ? displayGrahas : []}
            size={Math.round(size * chartScale)}
            showDegrees={showDegrees} showNakshatra={showNakshatra}
            showKaraka={showKaraka} showArudha={showArudha}
            arudhas={effectiveArudhas} transitGrahas={transitGrahas}
            comparisonGrahas={displayComparison}
            fontScale={fontScale} planetScale={planetScale}
            lagnas={displayLagnas}
            showTooltip={showTooltip}
          />
        )}

      </div>

      {/* SBC legend */}
      {showLegend && isSBC && (
        <div style={{
          display: 'flex', gap: '1.25rem', flexWrap: 'wrap',
          paddingTop: '0.5rem',
          borderTop: '1px solid var(--border-soft)',
          fontSize: '0.82rem',
          fontFamily: 'var(--font-chart-planets)',
          color: 'var(--text-muted)',
        }}>
          <span><span style={{ color: 'rgba(208,232,240,0.7)' }}>■</span> {t('sbc.moonNak')}</span>
          <span><span style={{ color: 'rgba(180,140,220,0.7)' }}>■</span> {t('sbc.tithi')}</span>
          <span><span style={{ color: 'rgba(100,210,160,0.7)' }}>■</span> {t('sbc.vara')}</span>
          <span>{t('sbc.rings')}</span>
        </div>
      )}
    </div>
  )
}

// ── Toggle widget ─────────────────────────────────────────────

function Toggle({
  label, value, onChange, hint,
}: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label title={hint} style={{
      display: 'flex', alignItems: 'center', gap: '0.35rem',
      cursor: 'pointer', userSelect: 'none',
    }}>
      <span style={{
        width: 30, height: 16, borderRadius: 8,
        background: value ? 'var(--gold-faint)' : 'var(--surface-3)',
        border: '1px solid',
        borderColor: value ? 'var(--gold)' : 'var(--border)',
        position: 'relative', display: 'inline-block',
        transition: 'background 0.2s, border-color 0.2s',
        flexShrink: 0,
      }}>
        <span style={{
          position: 'absolute', top: 2, left: value ? 13 : 2,
          width: 10, height: 10, borderRadius: '50%',
          background: value ? 'var(--gold)' : 'var(--text-muted)',
          transition: 'left 0.15s',
        }} />
      </span>
      <input
        type="checkbox"
        checked={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.checked)}
        style={{ display: 'none' }}
      />
      <span style={{
        fontSize: '0.84rem',
        color: value ? 'var(--gold)' : 'var(--text-muted)',
        fontFamily: 'var(--font-chart-planets)',
        letterSpacing: 0,
        transition: 'color 0.15s',
      }}>
        {label}
      </span>
    </label>
  )
}

function ScaleSlider({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', width: '60px' }}>{label}</span>
      <input 
        type="range" min="0.7" max="2.4" step="0.05" 
        value={value} 
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: '70px', accentColor: 'var(--gold)' }}
      />
      <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', width: '32px' }}>
        {value.toFixed(2)}
      </span>
    </div>
  )
}

function SettingsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <circle cx="12" cy="12" r="3"></circle>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
    </svg>
  )
}
