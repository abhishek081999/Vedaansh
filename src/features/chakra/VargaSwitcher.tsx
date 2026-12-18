// VargaSwitcher.tsx — plan gated
'use client'
import { useRouter } from '@/i18n/navigation'
import { Settings2 } from 'lucide-react'
import React, { useState, useEffect, useRef } from 'react'
import { interactiveTransition } from '@/lib/ui/transitions'
import { ChakraSelector } from './ChakraSelector'
import type { GrahaData, Rashi, UserPlan, ArudhaData, LagnaData, ChartOutput } from '@/types/astrology'
import { buildArudhaBundle } from '@/lib/engine/arudhas'
import { getDashaLordPlacementHouses } from '@/lib/engine/activeHouses'
import { VARGA_UI_LIST, vargaUiList } from '@/lib/engine/vargas'
import { projectGrahasToVarga } from '@/lib/chart/projectVarga'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'

interface VargaMeta { name: string; full: string; topic: string; tier: 'free'|'gold'|'platinum' }

const VARGA_META: VargaMeta[] = VARGA_UI_LIST

const VARGA_SHORT_LABEL: Record<string, string> = {
  D1: 'Rashi',
  D9: 'Navamsha',
  D10: 'Dasamsha',
  D7: 'Saptamsha',
  D60: 'Shastyamsha',
  D5: 'Panchamsha',
  D6: 'Shashthamsha',
  D8: 'Ashtamsha',
  D81: 'Navanavamsha',
}

const MAX_DESKTOP_CHARTS = 4

function planLevel(plan: UserPlan) { return plan==='platinum'?2:plan==='gold'?1:0 }
function tierLevel(tier: VargaMeta['tier']) { return tier==='platinum'?2:tier==='gold'?1:0 }
function isUnlocked(meta: VargaMeta, plan: UserPlan) { return planLevel(plan)>=tierLevel(meta.tier) }

function hasVargaData(name: string, vargas: Record<string, GrahaData[]>) {
  return name === 'D1' || name in vargas
}

function VargaOptions({
  available,
  plan,
  vargas,
  short = false,
}: {
  available: VargaMeta[]
  plan: UserPlan
  vargas: Record<string, GrahaData[]>
  short?: boolean
}) {
  const t = useTranslations('chart.varga')
  const { hi } = useLang()
  const core = available.filter(v => v.tier === 'free')
  const extended = available.filter(v => v.tier !== 'free')
  const renderOpt = (v: VargaMeta) => {
    const unlocked = isUnlocked(v, plan)
    const ready = hasVargaData(v.name, vargas)
    const label = short
      ? `${v.name} · ${(hi ? undefined : VARGA_SHORT_LABEL[v.name]) ?? v.full}`
      : `${v.name} · ${v.full}`
    const suffix = !unlocked ? t('platinumSuffix') : !ready ? t('recalcSuffix') : ''
    return (
      <option key={v.name} value={v.name} disabled={!unlocked || !ready}>
        {label}{suffix}
      </option>
    )
  }
  return (
    <>
      <optgroup label={t('core')}>{core.map(renderOpt)}</optgroup>
      <optgroup label={t('extended')}>{extended.map(renderOpt)}</optgroup>
    </>
  )
}

interface Props {
  vargas: Record<string,GrahaData[]>; vargaLagnas: Record<string,Rashi>
  lagnas?: LagnaData
  ascRashi: Rashi; arudhas?: ArudhaData; userPlan?: UserPlan
  size?: number; moonNakIndex?: number; tithiNumber?: number; varaNumber?: number
  transitGrahas?: GrahaData[]; direction?: 'grid'|'column'
  comparisonGrahas?: GrahaData[] // partner chart
  onActiveVargaChange?: (v: string) => void
  mobileSelectedVarga?: string
  onMobileSelectedVargaChange?: (v: string) => void
  hideMobileSelector?: boolean
  chart?: ChartOutput
  transitMoonLon?: number
  /** Dense one-screen layout: exactly two charts, no add tile or topic hint. */
  compact?: boolean
  /** Houses (from the lagna) to shade on the D1 chart, in place of the dasha shading. */
  focusHouses?: number[]
}

function Pill({ meta, plan, state, onClick }: {
  meta:VargaMeta; plan:UserPlan; state:'primary'|'secondary'|'none'; onClick:()=>void
}) {
  const t = useTranslations('chart.varga')
  const unlocked = isUnlocked(meta, plan)
  const tierDisplayName = meta.tier === 'platinum' ? 'Platinum' : meta.tier === 'gold' ? 'Gold' : 'Free'
  return (
    <button
      onClick={onClick}
      title={unlocked ? `${meta.full} — ${meta.topic}` : t('requires', { tier: tierDisplayName })}
      style={{
        padding:'0.26rem 0.65rem', fontSize:'var(--text-sm)',
        fontFamily:'var(--font-mono)', cursor:'pointer',
        border:'1px solid', borderRadius:'4px', transition:interactiveTransition('0.12s'),
        background: !unlocked?'transparent':state==='primary'?'var(--gold-faint)':state==='secondary'?'var(--accent-glow)':'transparent',
        borderColor: !unlocked?'var(--border-soft)':state==='primary'?'var(--gold)':state==='secondary'?'var(--accent)':'var(--border)',
        color: !unlocked?'var(--text-muted)':state==='primary'?'var(--gold)':state==='secondary'?'var(--accent)':'var(--text-muted)',
        opacity: unlocked?1:0.5, display:'inline-flex', alignItems:'center', gap:'0.2rem',
      }}>
      {!unlocked && <span style={{fontSize:'var(--text-3xs)'}}>&#x1F512;</span>}
      {meta.name}
    </button>
  )
}

function UpgradeNudge({ plan }: { plan: UserPlan }) {
  return null
}

function ChartLabel({ meta, accent }: { meta: VargaMeta; accent: 'gold'|'blue' }) {
  const isGold = accent === 'gold'
  return (
    <div style={{ display:'flex', alignItems:'baseline', gap:'0.5rem', minWidth: 0, overflow: 'hidden' }}>
      <span style={{ fontFamily:'var(--font-display)', fontSize:'var(--text-base)', fontWeight: 600, lineHeight: 1.25, color: isGold ? 'var(--text-gold)' : 'var(--accent)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {meta.full}
      </span>
      <span style={{ fontFamily:'var(--font-mono)', fontSize:'var(--text-xs)', fontWeight: 600, color:'var(--text-muted)', flexShrink: 0 }}>
        {meta.name}
      </span>
    </div>
  )
}

const selectStyleBase: React.CSSProperties = {
  height: 30,
  padding: '0 0.55rem',
  fontSize: 'var(--text-sm)',
  background: 'var(--surface-1)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  fontFamily: 'inherit',
  cursor: 'pointer',
  maxWidth: '100%',
  minWidth: 0,
}

function SettingsBtn({
  open,
  onClick,
  label,
}: {
  open: boolean
  onClick: () => void
  label?: boolean
}) {
  const t = useTranslations('chart.varga')
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('settings')}
      title={open ? t('hideSettings') : t('settings')}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.35rem',
        flexShrink: 0,
        height: 30,
        minWidth: 30,
        padding: label ? '0 0.6rem' : 0,
        borderRadius: 8,
        border: `1px solid ${open ? 'var(--gold)' : 'var(--border)'}`,
        background: open ? 'var(--gold-faint)' : 'transparent',
        color: open ? 'var(--gold)' : 'var(--text-secondary)',
        cursor: 'pointer',
        fontSize: 'var(--text-xs)',
        fontWeight: 500,
      }}
    >
      <Settings2 size={14} aria-hidden />
      {label ? (open ? t('hideBtn') : t('settingsBtn')) : null}
    </button>
  )
}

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

function getCharaDrishtiHousesFromHouse(sourceHouse: number, asc: Rashi): number[] {
  const sourceSign = (((asc - 1) + (sourceHouse - 1)) % 12) + 1 as Rashi
  const targetSigns = getRashiDrishtiSigns(sourceSign)
  return targetSigns.map((sign) => ((sign - asc + 12) % 12) + 1)
}

export function VargaSwitcher({
  vargas, vargaLagnas, ascRashi, arudhas, userPlan='free', lagnas,
  size=500, moonNakIndex=0, tithiNumber=1, varaNumber=0,
  transitGrahas=[], direction='grid', onActiveVargaChange,
  mobileSelectedVarga,
  onMobileSelectedVargaChange,
  hideMobileSelector = false,
  chart, transitMoonLon, comparisonGrahas = [],
  compact = false,
  focusHouses,
}: Props) {
  const router = useRouter()
  const t = useTranslations('chart.varga')
  const { lang } = useLang()
  const VARGA_META = React.useMemo(() => vargaUiList(lang), [lang])
  const [selected, setSelected] = useState<string[]>(['D1', 'D9'])
  const [chartSettingsOpen, setChartSettingsOpen] = useState<Record<string, boolean>>({})
  const [isMobile, setIsMobile] = useState(false)
  const [enableCharaDrishti, setEnableCharaDrishti] = useState(false)
  const [selectedHouseByChart, setSelectedHouseByChart] = useState<Record<string, number | null>>({})

  // Compact (one-screen) mode: stretch the North chart into the frame's rectangle.
  const compactFrameRef = useRef<HTMLDivElement>(null)
  const [compactAspect, setCompactAspect] = useState(1)
  useEffect(() => {
    if (!compact || isMobile) return
    const el = compactFrameRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width <= 0 || height <= 0) return
      el.parentElement?.parentElement?.style.setProperty('--compact-frame-h', `${Math.floor(height)}px`)
      setCompactAspect(Math.min(1.9, Math.max(1, Math.round((width / height) * 20) / 20)))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [compact, isMobile])

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const available = VARGA_META

  function handleClick(meta: VargaMeta, slot = 1) {
    if (!isUnlocked(meta, userPlan)) { router.push('/pricing'); return }
    // Platinum-only charts need calculated data; nudge recalculate if missing
    if (!(meta.name in vargas) && meta.name !== 'D1') return
    const name = meta.name

    if (isMobile) {
      setSelected([name])
      if (onMobileSelectedVargaChange) onMobileSelectedVargaChange(name)
      if (onActiveVargaChange) onActiveVargaChange(name)
      return
    }

    // On Desktop: slot 0 stays D1; replace the chart in the given slot
    const base = selected.length >= 2 ? selected : [selected[0] || 'D1', 'D9']
    if (name === base[0]) return
    const next = [...base]
    next[slot] = name
    setSelected(next)
    if (onActiveVargaChange) onActiveVargaChange(name)
  }

  const canAddChart = !compact && direction === 'grid' && !isMobile && selected.length < MAX_DESKTOP_CHARTS

  function addChart() {
    const base = selected.length >= 2 ? selected : [selected[0] || 'D1', 'D9']
    const candidate = VARGA_META.find(v =>
      !base.includes(v.name) && isUnlocked(v, userPlan) && hasVargaData(v.name, vargas),
    )
    if (!candidate) return
    setSelected([...base, candidate.name])
  }

  function removeChart(slot: number) {
    setSelected(prev => prev.filter((_, i) => i !== slot))
  }

  function chartProps(name: string) {
    return {
      grahas: vargas[name] ?? vargas['D1'] ?? [],
      varAscRashi: (vargaLagnas[name] ?? ascRashi) as Rashi,
    }
  }

  // Logic for which charts to render
  const chartsToDisplay = React.useMemo(() => {
    if (isMobile) {
      const mobileCandidate = mobileSelectedVarga || selected[0]
      const mobileMeta = mobileCandidate ? VARGA_META.find(v => v.name === mobileCandidate) : null
      const mobileUnlocked = mobileMeta ? isUnlocked(mobileMeta, userPlan) : false
      if (mobileCandidate && mobileUnlocked) return [mobileCandidate]
      const firstVisible = selected.find(name => {
        const meta = VARGA_META.find(v => v.name === name)
        return meta ? isUnlocked(meta, userPlan) : true
      }) || 'D1'
      return [firstVisible]
    }
    
    // At least 2 on desktop; extras added via the + tile (grid layout only)
    const p1 = selected[0] || 'D1'
    const p2 = selected[1] || 'D9'
    const extras = direction === 'grid' && !compact ? selected.slice(2) : []
    return [p1, p2, ...extras]
  }, [selected, isMobile, userPlan, mobileSelectedVarga, VARGA_META, direction, compact])

  return (
    <div style={{ display:'flex',flexDirection:'column',gap:'0.6rem' }}>
      
      {/* ── Mobile Dropdown ── */}
      {isMobile && !hideMobileSelector ? (
        <div style={{
          padding: '0.4rem 0.6rem', background: 'var(--surface-2)',
          border: '1px solid var(--border-soft)', borderRadius: '6px',
        }}>
            <select 
            value={mobileSelectedVarga || chartsToDisplay[0]} 
            onChange={(e) => {
              const meta = VARGA_META.find(v => v.name === e.target.value)
              if (meta) handleClick(meta)
            }}
            style={{
              width: '100%', padding: '0.35rem 0.5rem', background: 'var(--surface-1)',
              color: 'var(--text-primary)', border: '1px solid var(--border)',
              borderRadius: '4px', fontSize: 'var(--text-sm)', fontFamily: 'inherit'
            }}
          >
            <VargaOptions available={available} plan={userPlan} vargas={vargas} />
          </select>
        </div>
      ) : null}

      {/* ── Chart Rendering ─────────────────────────────────── */}
      <div className={direction==='grid' && !isMobile ? `varga-grid${compact ? ' varga-grid-compact' : ''}` : ''} style={{
        display: (direction==='grid' && !isMobile) ? 'grid' : 'flex',
        flexDirection: (direction==='grid' && !isMobile) ? undefined : 'column',
        gap: '0.6rem',
      }}>
        {chartsToDisplay.map((name, idx) => {
          const meta = VARGA_META.find(v => v.name === name) ?? { name, full:name, topic:'', tier:'free' as const }
          const { grahas, varAscRashi } = chartProps(name)
          
          const { raw: vArudhas, bphs: vArudhasBphs } = buildArudhaBundle(varAscRashi, grahas)
          const selectedHouse = selectedHouseByChart[name] ?? null
          const dashaHouses = chart ? getDashaLordPlacementHouses(chart, grahas, varAscRashi) : []
          const highlightHouses = name === 'D1' && focusHouses?.length
            ? focusHouses
            : enableCharaDrishti
              ? (selectedHouse ? Array.from(new Set([selectedHouse, ...getCharaDrishtiHousesFromHouse(selectedHouse, varAscRashi)])) : [])
              : dashaHouses
          const rawTopic = meta.topic.includes(' — ') ? meta.topic.split(' — ')[1] : meta.topic
          const topic = rawTopic ? rawTopic.charAt(0).toUpperCase() + rawTopic.slice(1) : ''

          return (
            <div key={idx} className="fade-up varga-card" style={{
              padding: '0.4rem 0.5rem 0.5rem',
              background: 'var(--surface-1)',
              border: '1px solid var(--border-soft)',
              borderRadius: 'var(--r-md)',
              display: 'flex', flexDirection: 'column'
            }}>
              {/* Compact: header + Chara Drishti share one line so the chart gets the height */}
              <div style={compact ? {
                display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0,
                marginBottom: '0.3rem', paddingBottom: '0.3rem', borderBottom: '1px solid var(--border-soft)',
              } : { display: 'contents' }}>
              {/* Chart header row — label OR select, never both (avoids overlap) */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                minWidth: 0,
                ...(compact ? { flex: '1 1 auto' } : {
                  marginBottom: '0.3rem',
                  paddingBottom: '0.3rem',
                  borderBottom: '1px solid var(--border-soft)',
                }),
              }}>
                {isMobile || idx >= 1 ? (
                  <select
                    value={name}
                    onChange={(e) => {
                      const m = VARGA_META.find(v => v.name === e.target.value)
                      if (m) handleClick(m, idx)
                    }}
                    aria-label={t('select')}
                    style={{
                      ...selectStyleBase,
                      flex: isMobile ? 1 : '0 1 auto',
                      color: 'var(--text-gold)',
                      fontWeight: 600,
                    }}
                  >
                    <VargaOptions available={available} plan={userPlan} vargas={vargas} short={isMobile} />
                  </select>
                ) : (
                  <ChartLabel meta={meta} accent="gold" />
                )}

                <SettingsBtn
                  open={Boolean(chartSettingsOpen[name])}
                  onClick={() => setChartSettingsOpen((prev) => ({ ...prev, [name]: !prev[name] }))}
                  label={!isMobile}
                />
                {!isMobile && idx >= 2 ? (
                  <button
                    type="button"
                    onClick={() => removeChart(idx)}
                    aria-label={t('removeChart')}
                    title={t('removeChart')}
                    style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, height: 28, width: 28, borderRadius: 8,
                      border: '1px solid var(--border-soft)', background: 'transparent',
                      color: 'var(--text-muted)', cursor: 'pointer', fontSize: 'var(--text-base)', lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                ) : null}
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.4rem',
                marginBottom: compact ? 0 : '0.35rem',
                flexWrap: compact ? 'nowrap' : 'wrap',
                minHeight: 24,
                flexShrink: 0,
              }}>
                <button
                  type="button"
                  aria-pressed={enableCharaDrishti}
                  onClick={() => setEnableCharaDrishti((v) => !v)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                    padding: '0.2rem 0.65rem',
                    borderRadius: 99,
                    border: `1px solid ${enableCharaDrishti ? 'var(--gold)' : 'var(--border)'}`,
                    background: enableCharaDrishti ? 'var(--gold-faint)' : 'transparent',
                    color: enableCharaDrishti ? 'var(--gold)' : 'var(--text-secondary)',
                    fontSize: 'var(--text-xs)', fontWeight: 600, fontFamily: 'var(--font-body)',
                    cursor: 'pointer',
                    transition: interactiveTransition('0.15s'),
                  }}
                >
                  <span aria-hidden style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: enableCharaDrishti ? 'var(--gold)' : 'var(--border-bright)',
                  }} />
                  {t('charaDrishti')}
                </button>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', minWidth: 0 }}>
                  {enableCharaDrishti ? (
                    <>
                      <span style={{ fontSize: 'var(--text-xs)', color: selectedHouse ? 'var(--gold)' : 'var(--text-muted)', fontWeight: selectedHouse ? 700 : 400 }}>
                        {selectedHouse ? t('selectedHouse', { n: selectedHouse }) : t('clickHouse')}
                      </span>
                      {selectedHouse ? (
                        <button
                          type="button"
                          onClick={() => setSelectedHouseByChart((prev) => ({ ...prev, [name]: null }))}
                          style={{
                            padding: '0.12rem 0.5rem',
                            fontSize: 'var(--text-xs)',
                            borderRadius: 99,
                            border: '1px solid var(--border-soft)',
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                          }}
                        >
                          {t('clear')}
                        </button>
                      ) : null}
                    </>
                  ) : dashaHouses.length > 0 && !compact ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      <span aria-hidden style={{
                        width: 10, height: 10, borderRadius: 2,
                        background: 'rgba(253, 230, 138, 0.4)', border: '1px solid rgba(201,168,76,0.45)',
                      }} />
                      {t('dashaShade')}
                    </span>
                  ) : null}
                </div>
              </div>

              </div>

              <div className="varga-chart-frame" ref={compact && idx === 0 ? compactFrameRef : undefined}>
                <ChakraSelector
                  aspect={compact && !isMobile ? compactAspect : undefined}
                  ascRashi={varAscRashi} grahas={grahas} size={isMobile ? 300 : 440}
                  vargaName={name}
                  userPlan={userPlan} lagnas={lagnas} defaultStyle="north" arudhas={vArudhas} arudhasBphs={vArudhasBphs}
                  transitGrahas={projectGrahasToVarga(transitGrahas, name)}
                  comparisonGrahas={projectGrahasToVarga(comparisonGrahas, name)}
                  moonNakIndex={moonNakIndex}
                  tithiNumber={tithiNumber} varaNumber={varaNumber}
                  highlightHouses={highlightHouses}
                  interactive={enableCharaDrishti}
                  onHouseSelect={(house) =>
                    setSelectedHouseByChart((prev) => ({ ...prev, [name]: house }))
                  }
                  showSettingsOverride={Boolean(chartSettingsOpen[name])}
                  onToggleSettings={() =>
                    setChartSettingsOpen((prev) => ({ ...prev, [name]: !prev[name] }))
                  }
                  hideInternalSettingsToggle
                  settingsOverlay={compact}
                />
              </div>

              {/* Topic hint — compact single line */}
              {topic && !compact ? (
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontStyle: 'normal', textAlign: 'center', marginTop: '0.35rem' }}>
                  {topic}
                </div>
              ) : null}
            </div>
          )
        })}
        {canAddChart ? (
          <button
            type="button"
            onClick={addChart}
            aria-label={t('addChart')}
            title={t('addChart')}
            className="varga-add-tile"
            style={{
              gridColumn: '1 / -1',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              gap: '0.55rem',
              padding: '0.6rem 1rem',
              background: 'transparent',
              border: '1px dashed var(--border)',
              borderRadius: 'var(--r-md)',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              transition: interactiveTransition('0.15s'),
            }}
          >
            <span aria-hidden style={{
              width: 24, height: 24, borderRadius: '50%',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid var(--border)', fontSize: 'var(--text-base)', lineHeight: 1,
              color: 'var(--gold)',
            }}>+</span>
            <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>{t('addChart')}</span>
          </button>
        ) : null}
      </div>
    </div>



  )
}
