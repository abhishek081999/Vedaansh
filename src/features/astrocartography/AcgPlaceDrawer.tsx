'use client'
// ─────────────────────────────────────────────────────────────
//  AcgPlaceDrawer.tsx
//  What a clicked place means for this chart: relocated lagna and
//  houses, lines in orb read through the chart, when they switch on
//  (dasha and transits) and a solar return cast for the place.
// ─────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/ui/cn'
import css from './AcgPlaceDrawer.module.css'
import { apiFetch } from '@/lib/query/api'
import type { GrahaId, Rashi, UserPlan } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import { grahaName, rashiName } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { getAcgInterpretation } from '@/lib/engine/astroInterpretation'
import { linesNear, nearestLine, type ACGLineHit } from '@/lib/engine/acgProximity'
import { buildRelocatedChart } from '@/lib/engine/acgRelocation'
import { dashaWindowsFor, digBalaAt, lineFavor, type AcgChartProfile, type AcgNature } from '@/lib/engine/acgChartProfile'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { Link } from '@/i18n/navigation'
import { ACG_COLORS as COLORS, ACG_GLYPHS as GLYPHS, ACG_NAMES as NAMES } from '@/features/astrocartography/acgPalette'
import type { ACGLineData, ACGNatalInfo, ComparePoint } from '@/features/astrocartography/acgTypes'

interface RelocateResult { relocatedAsc: number; relocatedMc?: number }
interface TransitWindow { grahaId: GrahaId; angle: string; start: string; end: string; peak: string; minKm: number }
interface SolarReturn { ascRashi: Rashi; munthaRashi: number; sunHouse: number }

export const NATURE_COLOR: Record<AcgNature, string> = {
  yogakaraka: '#d4a017', benefic: '#16a34a', mixed: '#64748b', malefic: '#dc2626',
}

interface Props {
  point: [number, number]
  label?: string
  natalJd: number
  lines: ACGLineData[]
  visible: ReadonlySet<GrahaId>
  natal: ACGNatalInfo
  profile: AcgChartProfile | null
  userPlan: UserPlan
  isDark: boolean
  isMobile: boolean
  onClose: () => void
  onAddCompare?: (p: ComparePoint) => void
}

export function AcgPlaceDrawer({ point, label, natalJd, lines, visible, natal, profile, userPlan, isDark, isMobile, onClose, onAddCompare }: Props) {
  const { lang, tag } = useLang()
  const t = useTranslations('acg.drawer')
  const tMap = useTranslations('acg.map')
  const tNature = useTranslations('acg.nature')
  const tCoords = useTranslations('acg.coords')
  const gold = planMeetsUiGate(userPlan, 'gold')
  const [lat, lng] = point
  const planetLabel = (id: string) => grahaName(id as GrahaId, lang, NAMES[id] ?? id)
  const rashiLabel = (r: Rashi) => rashiName(r, lang, RASHI_NAMES[r] ?? '—')
  const fmtKm = (km: number) => Math.round(km).toLocaleString(tag)
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(tag, { month: 'short', year: 'numeric' })

  const [transits, setTransits] = useState<TransitWindow[] | null>(null)
  const [transitState, setTransitState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [sr, setSr] = useState<SolarReturn | null>(null)
  const [srState, setSrState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [added, setAdded] = useState(false)

  // Relocated lagna for the place.
  const relocQuery = useQuery({
    queryKey: ['acg', 'relocate', natalJd, lat, lng] as const,
    queryFn: () => apiFetch<RelocateResult>('/api/chart/relocate', { method: 'POST', json: { jd: natalJd, lat, lng } }),
  })
  const reloc = relocQuery.data ?? null
  // A new place starts with closed panels.
  const [shownPoint, setShownPoint] = useState(`${natalJd}|${lat}|${lng}`)
  if (shownPoint !== `${natalJd}|${lat}|${lng}`) {
    setShownPoint(`${natalJd}|${lat}|${lng}`)
    setTransits(null); setTransitState('idle'); setSr(null); setSrState('idle'); setAdded(false)
  }

  const relocated = useMemo(() => reloc
    ? buildRelocatedChart(reloc.relocatedAsc, natal.ayanamsha, natal.ascRashi, natal.grahas, reloc.relocatedMc)
    : null, [reloc, natal])

  const nearby: ACGLineHit[] = useMemo(() => linesNear(lat, lng, lines, { grahas: visible }).slice(0, 5), [lat, lng, lines, visible])
  const nearest = nearby[0] ?? nearestLine(lat, lng, lines, visible)
  const nearestInterp = nearest ? getAcgInterpretation(nearest.grahaId, nearest.angle, lang) : null
  const windows = useMemo(
    () => (profile && gold && nearby.length ? dashaWindowsFor(nearby.map(h => h.grahaId), profile, { limit: 4 }) : []),
    [profile, gold, nearby],
  )

  const loadTransits = async () => {
    setTransitState('loading')
    try {
      const j = await apiFetch<{ windows: TransitWindow[] }>(`/api/chart/acg-transits?natalJd=${natalJd}&lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}&years=3`)
      setTransits(j.windows); setTransitState('idle')
    } catch { setTransitState('error') }
  }

  const loadSolarReturn = async () => {
    if (natal.sunSidereal === undefined) return
    setSrState('loading')
    try {
      const now = new Date()
      const thisYear = now.getFullYear()
      const birthMonthDay = natal.birthDate.slice(5)
      const year = `${thisYear}-${birthMonthDay}` < now.toISOString().slice(0, 10) ? thisYear + 1 : thisYear
      const j = await apiFetch<{
        chart: { lagnas: { ascRashi: Rashi }; grahas: { id: string; rashi: number }[] }
        meta: { munthaRashi: number }
      }>('/api/chart/varshaphal', {
        method: 'POST',
        json: {
          natalSunSidereal: natal.sunSidereal, returnYear: year, latitude: lat, longitude: lng,
          timezone: 'UTC', birthPlace: label ?? `${lat.toFixed(2)}, ${lng.toFixed(2)}`, settings: natal.settings,
          natalName: natal.name, birthDate: natal.birthDate, natalAscRashi: natal.ascRashi,
        },
      })
      const asc = j.chart.lagnas.ascRashi
      const sun = j.chart.grahas.find(g => g.id === 'Su')
      setSr({ ascRashi: asc, munthaRashi: j.meta.munthaRashi, sunHouse: sun ? ((sun.rashi - asc + 12) % 12) + 1 : 0 })
      setSrState('idle')
    } catch { setSrState('error') }
  }

  // Planet chip tint: hex colour + 14 (fill) / 30 (border).
  const planetTint = (c: string): React.CSSProperties => ({ background: `${c}14`, border: `1px solid ${c}30` })

  const natureChip = (id: GrahaId, angle: ACGLineHit['angle']) => {
    if (!profile || !gold) return null
    const p = profile.grahas[id]
    if (!p) return null
    const f = lineFavor(profile, id, angle)
    const nat: AcgNature = p.nature === 'yogakaraka' ? 'yogakaraka' : f >= 0.35 ? 'benefic' : f <= -0.25 ? 'malefic' : 'mixed'
    return <span className={cn(css.chip, css[nat])}>{tNature(nat)}</span>
  }
  const digChip = (id: GrahaId, angle: ACGLineHit['angle']) => {
    const d = digBalaAt(id, angle)
    if (!d) return null
    return <span title={t(d === 'full' ? 'digFullHint' : 'digNoneHint')} className={cn(css.chip, d === 'full' ? css.digFull : css.digNone)}>{t(d === 'full' ? 'digFull' : 'digNone')}</span>
  }
  const dashaChip = (id: GrahaId) => {
    const role = profile?.grahas[id]?.dashaRole
    if (!role) return null
    return <span className={cn(css.chip, css.dasha)}>{t(role === 'antar' ? 'antarNow' : 'mahaNow')}</span>
  }

  return (
    <div
      className={cn(css.drawer, isDark && css.dark, isMobile && css.mobile)}
      style={nearest ? { borderColor: `${COLORS[nearest.grahaId]}40` } : undefined}
    >
      <button onClick={onClose} aria-label={t('close')} className={css.close}>✕</button>

      {/* Title */}
      <div className={css.title}>
        {nearest && (
          <div className={css.tile} style={{ background: `${COLORS[nearest.grahaId]}18`, color: COLORS[nearest.grahaId] }}>
            {GLYPHS[nearest.grahaId]}
          </div>
        )}
        <div className={css.titleText}>
          <div className={css.rising}>
            {relocated ? tMap('rising', { rashi: rashiLabel(relocated.ascRashi) }) : t('loading')}
          </div>
          {label && <div className={css.place}>{label}</div>}
          {nearest && (
            <div className={css.nearest} style={{ color: COLORS[nearest.grahaId] }}>
              {tMap('nearest', { planet: planetLabel(nearest.grahaId), line: nearest.angle, km: fmtKm(nearest.km) })}
            </div>
          )}
        </div>
      </div>

      {nearestInterp && (
        <p className={css.interp} style={nearest ? { borderColor: `${COLORS[nearest.grahaId]}30` } : undefined}>
          {nearestInterp}
        </p>
      )}

      {/* Lines in orb, read through the chart */}
      {nearby.length > 0 ? (
        <div className={css.section}>
          <div className={css.sectionLabel}>{tMap('nearbyTitle')}</div>
          <div className={css.nearby}>
            {nearby.map(h => (
              <div key={`${h.grahaId}-${h.angle}`} className={css.nearbyRow}>
                <span style={{ color: COLORS[h.grahaId] }}>{GLYPHS[h.grahaId]}</span>
                <b>{planetLabel(h.grahaId)} {h.angle}</b>
                <span className={css.sub}>{tMap('km', { km: fmtKm(h.km) })}</span>
                {natureChip(h.grahaId, h.angle)}
                {digChip(h.grahaId, h.angle)}
                {dashaChip(h.grahaId)}
              </div>
            ))}
          </div>
        </div>
      ) : nearest ? (
        <p className={css.noneInOrb}>{tMap('noneInOrb')}</p>
      ) : null}

      {gold ? (
        <>
          {/* Relocated chart */}
          {relocated && (
            <div className={css.relocated}>
              <div className={css.sectionLabel}>{t('relocatedTitle')}</div>
              <div className={css.relocText}>
                {t('vargaLagnas', { d9: rashiLabel(relocated.d9Lagna), d10: rashiLabel(relocated.d10Lagna) })}
              </div>
              <div className={css.houseChips}>
                {relocated.grahas.filter(g => COLORS[g.grahaId]).map(g => (
                  <span
                    key={g.grahaId}
                    title={t('houseShift', { from: g.natalHouse, to: g.house })}
                    className={cn(css.chip, css.houseChip, g.house === g.natalHouse && css.houseSame)}
                    style={planetTint(COLORS[g.grahaId])}
                  >
                    <span style={{ color: COLORS[g.grahaId] }}>{GLYPHS[g.grahaId]}</span>
                    {g.natalHouse === g.house ? t('house', { h: g.house }) : t('houseShiftShort', { from: g.natalHouse, to: g.house })}
                    {g.nearAngle && <span className={css.gold}>· {g.nearAngle}</span>}
                  </span>
                ))}
              </div>
              {relocated.kendra.length > 0 && (
                <div className={css.kendra}>
                  {t('kendra', { list: relocated.kendra.map(planetLabel).join(', ') })}
                  {relocated.leftKendra.length > 0 && ` · ${t('leftKendra', { list: relocated.leftKendra.map(planetLabel).join(', ') })}`}
                </div>
              )}
            </div>
          )}

          {/* Dasha timing */}
          {windows.length > 0 && (
            <div className={css.section}>
              <div className={css.sectionLabel}>{t('dashaTitle')}</div>
              {windows.map(w => (
                <div key={`${w.lord}-${w.level}-${w.start}`} className={css.timeRow}>
                  <span style={{ color: COLORS[w.lord] }}>{GLYPHS[w.lord]}</span>
                  <span>{w.level === 1 ? t('maha', { planet: planetLabel(w.lord) }) : t('antar', { planet: planetLabel(w.lord), parent: planetLabel(w.parent ?? '') })}</span>
                  <span className={css.timeDates}>{fmtDate(w.start)} – {fmtDate(w.end)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Transits over the place */}
          <div className={css.section}>
            <div className={css.sectionLabel}>{t('transitTitle')}</div>
            {transits === null ? (
              <button className={css.btn} onClick={loadTransits} disabled={transitState === 'loading'}>
                {transitState === 'loading' ? t('loading') : transitState === 'error' ? t('retry') : t('transitButton')}
              </button>
            ) : transits.length === 0 ? (
              <div className={css.none}>{t('transitNone')}</div>
            ) : (
              transits.slice(0, 8).map((w, i) => (
                <div key={i} className={css.timeRow}>
                  <span style={{ color: COLORS[w.grahaId] }}>{GLYPHS[w.grahaId]}</span>
                  <span>{planetLabel(w.grahaId)} {w.angle}</span>
                  <span className={css.timeDates}>{fmtDate(w.start)} – {fmtDate(w.end)} · {t('peak', { date: fmtDate(w.peak) })}</span>
                </div>
              ))
            )}
          </div>

          {/* Solar return here */}
          {natal.sunSidereal !== undefined && (
            <div className={css.section}>
              <div className={css.sectionLabel}>{t('srTitle')}</div>
              {sr ? (
                <div className={css.srResult}>
                  {t('srResult', { lagna: rashiLabel(sr.ascRashi), muntha: rashiLabel(sr.munthaRashi as Rashi), house: sr.sunHouse })}
                </div>
              ) : (
                <button className={css.btn} onClick={loadSolarReturn} disabled={srState === 'loading'}>
                  {srState === 'loading' ? t('loading') : srState === 'error' ? t('retry') : t('srButton')}
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className={css.teaser}>
          {t('goldTeaser')} <Link href="/pricing" className={css.teaserLink}>{t('viewPlans')}</Link>
        </div>
      )}

      {/* Coordinates + compare */}
      <div className={css.coords}>
        {[
          { key: 'latitude', val: `${Math.abs(lat).toFixed(3)}°${tCoords(lat >= 0 ? 'north' : 'south')}` },
          { key: 'longitude', val: `${Math.abs(lng).toFixed(3)}°${tCoords(lng >= 0 ? 'east' : 'west')}` },
        ].map(({ key, val }) => (
          <div key={key} className={css.coord}>
            <div className={css.coordKey}>{tCoords(key)}</div>
            <div className={css.coordVal}>{val}</div>
          </div>
        ))}
      </div>
      {onAddCompare && (
        <button
          className={cn(css.btn, css.btnWide)}
          disabled={added}
          onClick={() => {
            onAddCompare({ id: `${lat.toFixed(3)},${lng.toFixed(3)}`, label: label ?? `${Math.abs(lat).toFixed(2)}°${tCoords(lat >= 0 ? 'north' : 'south')} ${Math.abs(lng).toFixed(2)}°${tCoords(lng >= 0 ? 'east' : 'west')}`, lat, lng })
            setAdded(true)
          }}
        >
          {added ? t('added') : t('addCompare')}
        </button>
      )}
    </div>
  )
}
