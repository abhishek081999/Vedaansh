// ─────────────────────────────────────────────────────────────
//  src/features/planets/GrahaTable.tsx
//  High-precision 'Micro-Details' table — clean, non-distorted
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'

import {
  GrahaData, LagnaData, UpagrahaData, RASHI_SHORT, RASHI_NAMES, NAKSHATRA_SHORT, NAKSHATRA_NAMES,
  GRAHA_NAMES, Rashi, GrahaId
} from '@/types/astrology'
import { SIGN_INTERPRETATIONS, NAKSHATRA_INTERPRETATIONS, DIGNITY_INTERPRETATIONS } from '@/lib/engine/interpretations'
import { PlanetTooltipCard, type PlanetTooltipData } from '@/components/ui/PlanetHoverTooltip'

import { useAppLayout } from '@/components/providers/LayoutProvider'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, KARAKA_SHORT_HI, NAKSHATRA_HI, RASHI_HI, termHi } from '@/i18n/jyotish'
import { ConditionBadges } from '@/features/planets/AdvancedAnalysisPanel'
import { VARGA_META, getVargaPosition, PLATINUM_VARGAS, vargaText } from '@/lib/engine/vargas'
import { getMarakaBadhakaFlags } from '@/lib/engine/marakaBadhaka'
import { GRAHA_DISPLAY_COLOR } from '@/lib/engine/grahaDisplayColors'
import css from './GrahaTable.module.css'

// ── Helpers ──────────────────────────────────────────────────

function fmtDeg(totalDeg: number) {
  const rashiBase   = Math.floor(totalDeg / 30)
  const degInRashi  = totalDeg % 30
  const d = Math.floor(degInRashi)
  const m = Math.floor((degInRashi - d) * 60)
  const s = Math.floor(((degInRashi - d) * 60 - m) * 60)
  const rshort = RASHI_SHORT[(rashiBase % 12 + 1) as Rashi]
  return {
    deg:      d,
    min:      m,
    sec:      s,
    rshort,
    rashiIdx: (rashiBase % 12 + 1) as Rashi,
  }
}

function getNak(totalDeg: number) {
  const nakSize   = 360 / 27
  const nakIdx    = Math.floor(totalDeg / nakSize)
  const degInNak  = totalDeg % nakSize
  const pada      = Math.floor(degInNak / (nakSize / 4)) + 1
  return { name: NAKSHATRA_NAMES[nakIdx % 27], pada }
}

function getNav(totalDeg: number): Rashi {
  const navSize = 30 / 9
  return (Math.floor((totalDeg % 360) / navSize) % 12 + 1) as Rashi
}

const DIGNITY_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  exalted:       { bg: 'rgba(201,168,76,0.12)',  color: 'var(--gold)',  label: 'Exalted'   },
  moolatrikona:  { bg: 'rgba(201,168,76,0.10)',  color: 'var(--gold)',  label: 'Moola'     },
  own:           { bg: 'rgba(201,168,76,0.10)',  color: 'var(--gold)',  label: 'Own'       },
  great_friend:  { bg: 'rgba(78,205,196,0.10)',  color: 'var(--teal)',  label: 'Gr.Friend' },
  friend:        { bg: 'rgba(78,205,196,0.08)',  color: 'var(--teal)',  label: 'Friend'    },
  neutral:       { bg: 'transparent',            color: 'var(--text-muted)', label: 'Neutral' },
  enemy:         { bg: 'rgba(224,123,142,0.08)', color: 'var(--rose)',  label: 'Enemy'     },
  great_enemy:   { bg: 'rgba(224,123,142,0.08)', color: 'var(--rose)',  label: 'Gr.Enemy'  },
  debilitated:   { bg: 'rgba(224,123,142,0.12)', color: 'var(--rose)',  label: 'Debil.'    },
}

// ── Legend badge ─────────────────────────────────────────────

function LBadge({ label, bg, color }: { label: string; bg: string; color: string }) {
  return (
    <span style={{
      background: bg, color, padding: '1px 5px',
      borderRadius: 3, fontSize: 'var(--text-3xs)', fontWeight: 600,
      lineHeight: 1.4, display: 'inline-block',
    }}>
      {label}
    </span>
  )
}

// ── Types ─────────────────────────────────────────────────────

interface BodyInfo {
  id?:      GrahaId | string
  name:     string
  totalDeg: number
  isRetro?: boolean
  karaka?:  string | null
  color?:   string
  avastha?: { baladi: string; jagradadi: string }
  dignity?: string
  conditions?: any
  group?:   'graha' | 'lagna' | 'upa'
}



interface GrahaTableProps {
  grahas:     GrahaData[]
  lagnas?:    LagnaData
  upagrahas?: Record<string, UpagrahaData>
  limited?:   boolean
  vargas?:      Record<string, GrahaData[]>
  vargaLagnas?: Record<string, Rashi>
  /** Initial varga only — not kept in sync with chart switcher */
  defaultVarga?: string
  arudhas?:   any
}



// ── Component ────────────────────────────────────────────

export function GrahaTable({ grahas, lagnas, upagrahas, limited = false, vargas, vargaLagnas, defaultVarga = 'D1', arudhas }: GrahaTableProps) {
  const { openWorkspace } = useAppLayout()
  const t = useTranslations('chart.grahaTable')
  const { hi } = useLang()
  const rashiShort = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_SHORT[r])
  const nakLabel = (totalDeg: number, en: string) => (hi ? NAKSHATRA_HI[Math.floor(totalDeg / (360 / 27)) % 27] : en)
  // Independent of VargaSwitcher — only changes via this table's own dropdown
  const [selectedVarga, setSelectedVarga] = React.useState<string>(defaultVarga)
  const [showWideColumns, setShowWideColumns] = useState(false)
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetTooltipData | null>(null)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [isMounted, setIsMounted] = useState(false)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tableScrollerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => { setIsMounted(true) }, [])



  // 1. Identify which Graha set to use for coordinates
  // Use the selected varga's grahas if available, otherwise fallback to root grahas (D1)
  const currentVargaGrahas = (vargas && vargas[selectedVarga]) ? vargas[selectedVarga] : grahas

  // 2. Prepare the bodies list for the table
  // Order: Lagna + Arudha Lagna (top), the 9 grahas, then other points, then upagrahas
  const bodies = useMemo(() => {
    const list: BodyInfo[] = []
    const pushLagna = (name: string, deg: number) => {
      if (Number.isFinite(deg)) list.push({ name, totalDeg: deg, color: 'var(--text-gold)', group: 'lagna' })
    }

    // 1. Lagna and Arudha Lagna (top)
    if (selectedVarga === 'D1' && lagnas) {
      pushLagna(t('lagnas.lagna'), lagnas.ascDegree)
      if (arudhas && arudhas.AL) pushLagna(t('lagnas.al'), (arudhas.AL - 1) * 30 + (lagnas.ascDegree % 30))
    } else if (lagnas) {
      // Find the specific Varga Lagna rashi
      const vLagnaRashi = (vargaLagnas && vargaLagnas[selectedVarga]) || lagnas.ascRashi || 1
      const vPosition = getVargaPosition(lagnas.ascDegree, selectedVarga as any)
      pushLagna(
        t('lagnas.vargaLagna', { varga: selectedVarga }),
        vPosition ? vPosition.totalDegree : (vLagnaRashi - 1) * 30,
      )
    }

    // 2. The 9 grahas, then any other bodies
    const mainIds = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
    const displayGrahas = (vargas && vargas[selectedVarga]) || vargas?.D1 || []
    const rank = (id: string) => { const i = mainIds.indexOf(id); return i === -1 ? mainIds.length : i }

    displayGrahas
      .filter(g => !limited || mainIds.includes(g.id))
      .map((g, i) => ({ g, i }))
      .sort((a, b) => rank(a.g.id) - rank(b.g.id) || a.i - b.i)
      .forEach(({ g }) => {
        list.push({
          id:       g.id,
          name:     hi ? GRAHA_HI[g.id] : GRAHA_NAMES[g.id],
          totalDeg: g.totalDegree,
          isRetro:  g.isRetro,
          karaka:   g.charaKaraka,
          color:    g.isRetro ? 'var(--rose)' : 'inherit',
          avastha:  g.avastha,
          dignity:  g.dignity,
          conditions: g,
          group:    'graha',
        })
      })

    // 3. Other special lagnas (D1, expanded view)
    if (selectedVarga === 'D1' && lagnas && !limited) {
      pushLagna(t('lagnas.bl'),      lagnas.bhavaLagna)
      pushLagna(t('lagnas.hl'),      lagnas.horaLagna)
      pushLagna(t('lagnas.gl'),      lagnas.ghatiLagna)
      pushLagna(t('lagnas.vl'),      lagnas.vighatiLagna)
      pushLagna(t('lagnas.varnada'), lagnas.varnadaLagna)
      pushLagna(t('lagnas.sl'),      lagnas.sriLagna)
      pushLagna(t('lagnas.pp'),      lagnas.pranapada)
      pushLagna(t('lagnas.il'),      lagnas.induLagna)
      pushLagna(t('lagnas.bb'),      lagnas.bhriguBindu)
    }

    // 4. Upagrahas only in D1 (at the bottom)
    if (upagrahas && !limited && selectedVarga === 'D1') {
      Object.values(upagrahas).forEach(d => {
        list.push({ name: hi ? termHi(d.name) : d.name, totalDeg: d.lonSidereal, color: 'var(--text-secondary)', group: 'upa' })
      })
    }

    return list
  }, [selectedVarga, lagnas, upagrahas, vargaLagnas, limited, arudhas, vargas, hi, t])

  const vargaOptions = vargas ? Object.keys(vargas)
    .sort((a, b) => {
      if (a === 'Chalit') return -1; if (b === 'Chalit') return 1
      const order = PLATINUM_VARGAS as string[]
      const ia = order.indexOf(a)
      const ib = order.indexOf(b)
      if (ia >= 0 && ib >= 0) return ia - ib
      if (ia >= 0) return -1
      if (ib >= 0) return 1
      const numA = parseInt(a.replace(/\D/g, '') || '0', 10)
      const numB = parseInt(b.replace(/\D/g, '') || '0', 10)
      return numA - numB || a.localeCompare(b)
    }) : ['D1']

  // Normalized Lagna for house calculations
  const currentLagnaRashi = (selectedVarga === 'D1')
    ? (lagnas?.ascRashi || 1)
    : ((vargaLagnas && vargaLagnas[selectedVarga]) || (lagnas?.ascRashi || 1))

  const moonNakIdx = useMemo(() => {
    const m = grahas.find(g => g.id === 'Mo')
    return m ? m.nakshatraIndex : null
  }, [grahas])

  const NAVTARA_MAP: Record<number, { label: string; color: string }> = {
    0: { label: 'Janma',   color: 'var(--text-muted)' },
    1: { label: 'Sampat',  color: 'var(--teal)' },
    2: { label: 'Vipat',   color: 'var(--rose)' },
    3: { label: 'Kshema',  color: 'var(--teal)' },
    4: { label: 'Pratyari',color: 'var(--rose)' },
    5: { label: 'Sadhaka', color: 'var(--teal)' },
    6: { label: 'Vadha',   color: 'var(--rose)' },
    7: { label: 'Mitra',   color: 'var(--teal)' },
    8: { label: 'Ati-Mitra', color: 'var(--gold)' },
  }

  const wide = showWideColumns
  const heads = [
    t('head.body'),
    t('head.pos'),
    t('head.nak'),
    selectedVarga === 'D1' ? 'D9' : 'D1',
    t('head.dignity'),
    ...(wide ? [t('head.avastha')] : []),
  ]
  // Hindi sign names are full words (वृश्चिक), so its D9 column needs more room
  const colWidths = wide ? [24, 17, 22, 9, 12, 16] : hi ? [29, 20, 23, 12, 16] : [31, 20, 24, 8, 17]

  return (
    <div className={css.wrap}>

      {/* ── Toolbar ─────────────────────────────────────── */}
      <div className={css.toolbar}>
        <span className={css.title}>
          {t('micro')}{selectedVarga !== 'D1' ? ` · ${selectedVarga}` : ''}
        </span>
        <div className={css.tools}>
          <button
            type="button"
            className={css.toggle}
            onClick={() => setShowWideColumns((v) => !v)}
            title={wide ? t('compact') : t('wider')}
            aria-pressed={wide}
          >
            {wide ? t('less') : t('more')}
          </button>
          {vargas && (
            <select
              className={css.select}
              aria-label={t('varga')}
              value={selectedVarga}
              onChange={(e) => setSelectedVarga(e.target.value)}
            >
              {vargaOptions.map(opt => (
                <option key={opt} value={opt}>
                  {opt}{VARGA_META[opt]?.full ? ` (${vargaText(opt, hi ? 'hi' : 'en')?.full ?? VARGA_META[opt].full})` : ''}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div ref={tableScrollerRef} className={css.scroller}>
        <table className={css.table} style={{ minWidth: wide ? 600 : 336 }}>
          <colgroup>
            {colWidths.map((w, k) => <col key={k} style={{ width: `${w}%` }} />)}
          </colgroup>

          <thead>
            <tr>
              {heads.map((h) => <th key={h} className={css.th} scope="col">{h}</th>)}
            </tr>
          </thead>

          <tbody>
            {bodies.map((b, i) => {
              const { deg, min, sec, rshort, rashiIdx } = fmtDeg(b.totalDeg)
              const nak = getNak(b.totalDeg)
              const nav = getNav(b.totalDeg)
              const natalGraha = b.id ? grahas.find(g => g.id === b.id) : undefined
              const isMainPlanet = ['Su','Mo','Ma','Me','Ju','Ve','Sa','Ra','Ke'].includes(b.id as string)
              const mb = isMainPlanet && b.id
                ? getMarakaBadhakaFlags(currentLagnaRashi as Rashi, String(b.id))
                : null
              const prev = bodies[i - 1]
              const groupLabel = prev && prev.group !== b.group && b.group !== 'graha'
                ? t(b.group === 'lagna' ? 'groups.lagnas' : 'groups.upagrahas')
                : null
              const tara = (() => {
                if (moonNakIdx === null || !isMainPlanet) return null
                const currentNakIdx = Math.floor(b.totalDeg / (360 / 27)) % 27
                const nt = NAVTARA_MAP[((currentNakIdx - moonNakIdx + 27) % 27) % 9]
                return { label: hi ? termHi(nt.label) : nt.label, color: nt.color }
              })()
              const dig = b.dignity ? (DIGNITY_STYLE[b.dignity] ?? DIGNITY_STYLE.neutral) : null

              return (
                <React.Fragment key={`${b.name}-${i}`}>
                {groupLabel && (
                  <tr className={css.group}>
                    <td className={css.td} colSpan={heads.length}><span className={css.groupLabel}>{groupLabel}</span></td>
                  </tr>
                )}
                <tr
                  className={`${css.row}${isMainPlanet ? ` ${css.rowLink}` : ''}`}
                  onClick={() => {
                    if (!isMainPlanet || !b.id) return
                    openWorkspace('planets', { type: 'planet', planet: b.id as GrahaId })
                  }}
                  title={isMainPlanet ? t('openPlanet', { name: b.name }) : undefined}
                >
                  {/* Body */}
                  <td className={css.td}>
                    <div className={css.body}>
                      {isMainPlanet && (
                        <span aria-hidden className={css.code} style={{ color: GRAHA_DISPLAY_COLOR[b.id as GrahaId] }}>{b.id}</span>
                      )}
                      <span
                        className={css.name}
                        onMouseEnter={(e) => {
                          if (!isMainPlanet || !natalGraha) return
                          setMousePos({ x: e.clientX, y: e.clientY })
                          if (hoverTimer.current) clearTimeout(hoverTimer.current)
                          hoverTimer.current = setTimeout(() => {
                            const house = ((rashiIdx - currentLagnaRashi + 12) % 12) + 1
                            setHoveredPlanet({
                              id: String(b.id), name: b.name, totalDeg: b.totalDeg,
                              isRetro: b.isRetro, dignity: b.dignity, avastha: b.avastha,
                              nakshatraName: nak.name, pada: nak.pada, house,
                              nakshatraIndex: Math.floor(b.totalDeg / (360/27)) % 27,
                              charaKaraka: b.karaka ?? undefined,
                              isCombust: natalGraha.isCombust,
                              isMaraka: mb?.isMaraka,
                              isBadhaka: mb?.isBadhaka,
                              marakaCancelledByTrikona: mb?.marakaCancelledByTrikona,
                              gandanta: b.conditions?.gandanta,
                              pushkara: b.conditions?.pushkara,
                              mrityuBhaga: b.conditions?.mrityuBhaga,
                              yuddha: b.conditions?.yuddha,
                            })
                          }, 200)
                        }}
                        onMouseLeave={() => { if (hoverTimer.current) clearTimeout(hoverTimer.current); setHoveredPlanet(null) }}
                        style={{ color: b.isRetro ? 'var(--rose)' : b.group === 'graha' ? 'var(--text-primary)' : b.color }}
                      >
                        {b.name}
                      </span>
                      {b.isRetro && <sup className={css.retro} title="Retrograde">R</sup>}
                      {b.karaka && <span className={css.karaka}>{hi ? KARAKA_SHORT_HI[b.karaka] ?? b.karaka : b.karaka}</span>}
                      {(b.conditions || mb?.isMaraka || mb?.isBadhaka) && (
                        <span className={css.badges}>
                          <ConditionBadges
                            graha={b.conditions}
                            isMaraka={mb?.isMaraka}
                            isBadhaka={mb?.isBadhaka}
                          />
                        </span>
                      )}
                    </div>
                  </td>
                  {/* Sign + degree */}
                  <td className={`${css.td} ${css.deg}`}>
                    <span className={css.sign}>{hi ? rashiShort(rashiIdx) : rshort}</span>{' '}
                    <span className={css.degMain}>{deg}°</span>
                    <span className={css.degSub}>{String(min).padStart(2,'0')}′{wide ? `${String(sec).padStart(2,'0')}″` : ''}</span>
                  </td>
                  {/* Nakshatra */}
                  <td className={css.td} title={tara ? `${nakLabel(b.totalDeg, nak.name)} ${nak.pada} · ${tara.label}` : undefined}>
                    <span className={css.nak}>
                      {tara && !wide && <span aria-hidden className={css.taraDot} style={{ background: tara.color }} />}
                      <span className={css.nakName}>{nakLabel(b.totalDeg, nak.name)}</span>
                      <span className={css.pada}>{nak.pada}</span>
                      {tara && wide && <span className={css.tara} style={{ color: tara.color }}>{tara.label}</span>}
                    </span>
                  </td>
                  {/* D9 (or natal sign in a varga view) */}
                  <td className={css.td}>
                    <span className={css.d9}>
                      {selectedVarga === 'D1' ? rashiShort(nav) : (natalGraha ? rashiShort(natalGraha.rashi) : '—')}
                    </span>
                  </td>
                  {/* Dignity */}
                  <td className={css.td}>
                    {dig && b.dignity
                      ? <span className={css.dignity} style={{ color: dig.color }}>{t.has(`dignity.${b.dignity}`) ? t(`dignity.${b.dignity}`) : dig.label}</span>
                      : <span className={css.muted}>—</span>}
                  </td>
                  {/* Avastha (wide only) */}
                  {wide && (
                    <td className={css.td}>
                      {b.avastha
                        ? <span>{hi ? termHi(b.avastha.baladi) : b.avastha.baladi} <span className={css.muted} style={{ fontSize: 'var(--text-3xs)' }}>{hi ? termHi(b.avastha.jagradadi) : b.avastha.jagradadi}</span></span>
                        : <span className={css.muted}>—</span>}
                    </td>
                  )}
                </tr>
                </React.Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* ── Tooltip Portal ── */}
      {isMounted && hoveredPlanet && (
        <PlanetTooltipCard
          planet={hoveredPlanet}
          x={mousePos.x} y={mousePos.y}
          onClose={() => setHoveredPlanet(null)}
        />
      )}

      {/* ── Legend ── */}
      <div className={css.legend}>
        {[
          { key: 'C', code: hi ? 'अ' : 'C', bg: 'rgba(245,158,11,0.12)', color: '#f59e0b', border: 'rgba(245,158,11,0.35)' },
          { key: 'M', code: hi ? 'मा' : 'M', bg: 'rgba(224,123,142,0.12)', color: 'var(--rose)', border: 'rgba(224,123,142,0.35)' },
          { key: 'B', code: hi ? 'बा' : 'B', bg: 'rgba(201,132,42,0.12)', color: '#c9842a', border: 'rgba(201,132,42,0.35)' },
          { key: 'G', code: hi ? 'ग' : 'G', bg: 'rgba(244,63,94,0.1)',   color: '#fb7185',  border: 'rgba(244,63,94,0.3)'   },
          { key: 'P', code: hi ? 'पु' : 'P', bg: 'rgba(78,205,196,0.1)', color: 'var(--teal)', border: 'rgba(78,205,196,0.3)' },
          { key: 'Y', code: hi ? 'यु' : 'Y', bg: 'rgba(129,140,248,0.1)', color: '#818cf8',  border: 'rgba(129,140,248,0.3)' },
        ].map(({ key, code, bg, color, border }) => (
          <div key={key} className={css.legendItem}>
            <span className={css.legendCode} style={{ background: bg, color, border: `1px solid ${border}`, fontFamily: hi ? 'var(--font-deva)' : undefined }}>{code}</span>
            <span>{t(`legend.${key}`)}</span>
          </div>
        ))}
      </div>

    </div>
  )
}
