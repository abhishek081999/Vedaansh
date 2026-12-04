'use client'
// ─────────────────────────────────────────────────────────────
//  AstroCartographyAnalysis.tsx
//  Tabbed ACG analysis: Top Cities · Parans · Planetary Guide
// ─────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { getAcgInterpretation } from '@/lib/engine/astroInterpretation'
import { grahaName, nakshatraName } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import type { GrahaId, UserPlan } from '@/types/astrology'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { scoreLocation } from '@/lib/engine/acgProximity'
import { dashaWindowsFor, scoreLocationForChart, type AcgChartProfile } from '@/lib/engine/acgChartProfile'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { Link } from '@/i18n/navigation'
import { ACG_COLORS, ACG_GLYPHS, ACG_NAMES } from '@/features/astrocartography/acgPalette'
import { MAJOR_CITIES } from '@/features/astrocartography/acgCities'
import { AcgComparePanel } from '@/features/astrocartography/AcgComparePanel'
import { AcgCouplePanel, type PartnerState } from '@/features/astrocartography/AcgCouplePanel'
import type { ACGLineData, ACGParan, ACGStarParan, ComparePoint } from '@/features/astrocartography/acgTypes'
import { cn } from '@/lib/ui/cn'
import css from './AstroCartographyAnalysis.module.css'

const GLYPHS = ACG_GLYPHS
const NAMES = ACG_NAMES

/** Class setting --gc to the graha's ACG_COLORS line colour (see the module). */
const graha = (id: string): string | undefined => (id in ACG_COLORS ? css[`g${id}`] : undefined)

interface Props {
  visiblePlanets: Set<GrahaId>
  parans: ACGParan[]
  starParans?: ACGStarParan[]
  natalData?: ACGLineData[]
  profile?: AcgChartProfile | null
  userPlan?: UserPlan
  comparePoints?: ComparePoint[]
  onAddCompare?: (p: ComparePoint) => void
  onRemoveCompare?: (id: string) => void
  onFocusPlace?: (p: ComparePoint) => void
  partner?: PartnerState | null
  onPartner?: (p: PartnerState | null) => void
  activeTab?: Tab
  onTabChange?: (tab: Tab) => void
  hideTabBar?: boolean
}

export type ACGAnalysisTab = 'cities' | 'parans' | 'compare' | 'couple' | 'guide'
type Tab = ACGAnalysisTab
type LifeArea = 'all' | 'career' | 'love' | 'home' | 'identity'
type CitySort = 'supportive' | 'intensity'

const ANGLE_MAP: Record<LifeArea, string[]> = {
  all:      ['AS', 'MC', 'DS', 'IC'],
  career:   ['MC'],
  love:     ['DS'],
  home:     ['IC'],
  identity: ['AS'],
}

// ─── Main Component ──────────────────────────────────────────

export function AstroCartographyAnalysis({
  visiblePlanets, parans, starParans = [], natalData, profile = null, userPlan = 'free',
  comparePoints = [], onAddCompare, onRemoveCompare, onFocusPlace, partner = null, onPartner,
  activeTab, onTabChange, hideTabBar = false,
}: Props) {
  const { lang, tag } = useLang()
  const tNature = useTranslations('acg.nature')
  const tStars = useTranslations('acg.stars')
  const weighted = planMeetsUiGate(userPlan, 'gold') && !!profile
  const [citySort, setCitySort] = useState<CitySort>('supportive')
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(tag, { month: 'short', year: 'numeric' })
  const tTabs = useTranslations('acg.analysisTabs')
  const tCities = useTranslations('acg.cities')
  const tNames = useTranslations('acg.cities.names')
  const tParans = useTranslations('acg.parans')
  const tPairs = useTranslations('acg.parans.pairs')
  const tGuide = useTranslations('acg.guide')
  const tAngles = useTranslations('acg.guide.angles')
  const tCoords = useTranslations('acg.coords')
  const planetLabel = (id: string) => grahaName(id as GrahaId, lang, NAMES[id] ?? id)
  const paranMeaning = (p1: string, p2: string) => {
    const k1 = `${p1}-${p2}`
    const k2 = `${p2}-${p1}`
    if (tPairs.has(k1)) return tPairs(k1)
    if (tPairs.has(k2)) return tPairs(k2)
    return tParans('fallback', { p1: planetLabel(p1), p2: planetLabel(p2) })
  }
  const hemisphere = (value: number, kind: 'lat' | 'lng') => {
    const dir = kind === 'lat'
      ? tCoords(value >= 0 ? 'north' : 'south')
      : tCoords(value >= 0 ? 'east' : 'west')
    return `${Math.abs(value).toFixed(2)}°${dir}`
  }
  const planets = Array.from(visiblePlanets)
  const [internalTab, setInternalTab] = useState<Tab>('cities')
  const tab = activeTab ?? internalTab
  const setTab = (next: Tab) => {
    if (onTabChange) onTabChange(next)
    else setInternalTab(next)
  }
  const [lifeArea, setLifeArea] = useState<LifeArea>('all')
  const [expandedCity, setExpandedCity] = useState<number | null>(null)

  // ── City scoring ──
  const topCities = useMemo(() => {
    if (!natalData || natalData.length === 0) return []

    const results = MAJOR_CITIES.map(city => {
      if (weighted && profile) {
        const w = scoreLocationForChart(city.lat, city.lng, natalData, parans, profile, { grahas: visiblePlanets })
        const closest = w.hits[0]
        return {
          ...city,
          score: citySort === 'supportive' ? w.net : w.intensity,
          supportive: w.supportive,
          challenging: w.challenging,
          closestPlanet: closest?.grahaId ?? null,
          lineType: closest?.angle ?? 'MC',
          minKm: closest?.km ?? Infinity,
          activePlanets: w.hits.map(h => ({ planet: h.grahaId, line: h.angle, km: h.km, favor: h.favor as number | null })),
          paranCount: w.parans.length,
          windows: dashaWindowsFor(w.hits.map(h => h.grahaId), profile, { limit: 3 }),
          hasHits: w.hits.length + w.parans.length > 0,
        }
      }
      const { score, lines, parans: paranHits } = scoreLocation(city.lat, city.lng, natalData, parans, { grahas: visiblePlanets })
      const closest = lines[0]
      return {
        ...city,
        score,
        supportive: 0,
        challenging: 0,
        closestPlanet: closest?.grahaId ?? null,
        lineType: closest?.angle ?? 'MC',
        minKm: closest?.km ?? Infinity,
        activePlanets: lines.map(h => ({ planet: h.grahaId, line: h.angle, km: h.km, favor: null as number | null })),
        paranCount: paranHits.length,
        windows: [] as ReturnType<typeof dashaWindowsFor>,
        hasHits: score > 0,
      }
    })

    return results.filter(c => c.hasHits).sort((a, b) => b.score - a.score).slice(0, 8)
  }, [natalData, parans, visiblePlanets, weighted, profile, citySort])

  const maxScore = Math.max(1, ...topCities.map(c => Math.abs(c.score)))

  const activeAngles = ANGLE_MAP[lifeArea]

  // ─── Render ───────────────────────────────────────────────
  return (
    <div className={css.root}>

      {!hideTabBar && (
        <div className={css.tabs}>
          {([
            ['cities', ''],
            ['parans', ''],
            ['compare', ''],
            ['couple', ''],
            ['guide',  ''],
          ] as [Tab, string][]).map(([id, icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(css.tab, tab === id && css.tabOn)}
            >
              {icon && <span>{icon}</span>}<span>{tTabs(id)}</span>
            </button>
          ))}
        </div>
      )}

      {/* ── Cities Tab ─────────────────────────────────────── */}
      {tab === 'cities' && (
        <section className={css.section}>
          <div className={css.intro}>
            {weighted ? tCities('introWeighted') : tCities('intro')}
          </div>

          {weighted ? (
            <div className={css.sorts}>
              {(['supportive', 'intensity'] as const).map(k => (
                <button key={k} onClick={() => setCitySort(k)} className={cn(css.toggle, css.sort, citySort === k && css.toggleOn)}>
                  {tCities(k === 'supportive' ? 'sortSupportive' : 'sortIntensity')}
                </button>
              ))}
            </div>
          ) : profile ? (
            <div className={css.teaser}>
              {tCities('goldTeaser')} <Link href="/pricing" className={css.teaserLink}>{tCities('viewPlans')}</Link>
            </div>
          ) : null}

          {topCities.length === 0 ? (
            <EmptyState icon="" message={tCities('empty')} />
          ) : (
            topCities.map((c, i) => {
              const expanded = expandedCity === i
              const barPct   = (Math.abs(c.score) / maxScore) * 100
              const barTone  = c.score < 0 ? css.bNeg : i === 0 || !c.closestPlanet ? css.bGold : css.bPlanet

              return (
                <div
                  key={i}
                  onClick={() => setExpandedCity(expanded ? null : i)}
                  className={cn(css.city, i === 0 && css.cityTop, expanded && css.cityOpen, c.closestPlanet && graha(c.closestPlanet), barTone)}
                >
                  <div className={css.cityHead}>
                    <div className={css.cityLeft}>
                      {/* Rank badge */}
                      <div className={cn(css.rank, i === 0 && css.rank1, i === 1 && css.rank2, i === 2 && css.rank3)}>
                        {`#${i + 1}`}
                      </div>
                      <div>
                        <div className={css.cityName}>
                          <span>{c.flag}</span> {tNames(c.id)}
                        </div>
                        {c.closestPlanet ? (
                          <div className={css.closest}>
                            {GLYPHS[c.closestPlanet]} {planetLabel(c.closestPlanet)} {c.lineType}
                            {Number.isFinite(c.minKm) ? ` ${tCities('offset', { km: Math.round(c.minKm) })}` : ''}
                          </div>
                        ) : c.paranCount > 0 ? (
                          <div className={css.paranOnly}>
                            {tCities('paranOnly', { n: c.paranCount })}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className={css.cityRight}>
                      <div className={css.right}>
                        <div className={css.score}>{c.score}</div>
                        {weighted && (
                          <div className={css.split}>
                            <span className={css.up}>▲{c.supportive}</span> <span className={css.down}>▼{c.challenging}</span>
                          </div>
                        )}
                      </div>
                      <span className={css.chev}>▾</span>
                    </div>
                  </div>

                  {/* Score bar */}
                  <div className={css.track}>
                    <div className={css.bar} style={{ width: `${barPct}%` }} />
                  </div>

                  {/* Expanded: active planets near this city */}
                  {expanded && c.activePlanets.length > 0 && (
                    <div className={css.chips}>
                      {c.activePlanets.map((ap, ai) => (
                        <div key={ai} className={cn(css.chip, graha(ap.planet))}>
                          <span>{GLYPHS[ap.planet]}</span>
                          <span>{ap.line}</span>
                          <span className={css.dim}>({tCities('km', { km: Math.round(ap.km) })})</span>
                          {ap.favor !== null && (
                            <span className={ap.favor >= 0.35 ? css.up : ap.favor <= -0.25 ? css.down : css.mixed}>
                              · {tNature(ap.favor >= 0.35 ? 'benefic' : ap.favor <= -0.25 ? 'malefic' : 'mixed')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {expanded && c.windows.length > 0 && (
                    <div className={css.windows}>
                      <div className={css.windowsHead}>{tCities('activeWhen')}</div>
                      {c.windows.map(w => (
                        <div key={`${w.lord}-${w.level}-${w.start}`}>
                          <span className={cn(css.gc, graha(w.lord))}>{GLYPHS[w.lord]}</span>{' '}
                          {w.level === 1 ? tCities('maha', { planet: planetLabel(w.lord) }) : tCities('antar', { planet: planetLabel(w.lord), parent: planetLabel(w.parent ?? '') })}
                          {' · '}{fmtDate(w.start)} – {fmtDate(w.end)}
                        </div>
                      ))}
                    </div>
                  )}
                  {expanded && onAddCompare && (
                    <button
                      onClick={e => { e.stopPropagation(); onAddCompare({ id: c.id, label: `${c.flag} ${tNames(c.id)}`, lat: c.lat, lng: c.lng }) }}
                      className={css.add}
                    >
                      {tCities('addCompare')}
                    </button>
                  )}
                </div>
              )
            })
          )}
        </section>
      )}

      {/* ── Parans Tab ─────────────────────────────────────── */}
      {tab === 'parans' && (
        <section className={css.section}>
          <div className={css.intro}>
            {tParans('intro')}
          </div>

          {parans.length === 0 ? (
            <EmptyState icon="" message={tParans('empty')} />
          ) : (
            parans.slice(0, 10).map((p, i) => (
              <div key={i} className={css.card}>
                {/* Header row */}
                <div className={css.paranHead}>
                  <div className={css.pair}>
                    <span className={cn(css.pairGlyph, graha(p.p1))}>{GLYPHS[p.p1]}</span>
                    <span className={css.times}>×</span>
                    <span className={cn(css.pairGlyph, graha(p.p2))}>{GLYPHS[p.p2]}</span>
                  </div>
                  <div className={css.grow}>
                    <div className={css.paranTitle}>{planetLabel(p.p1)} × {planetLabel(p.p2)}</div>
                    <div className={css.band}>{tParans('band', { lat: hemisphere(p.lat, 'lat') })}</div>
                    <div className={css.coords}>
                      {p.type ? `${p.type} · ` : ''}{hemisphere(p.lat, 'lat')} · {hemisphere(p.lon, 'lng')}
                    </div>
                  </div>
                  {/* Dual color swatch */}
                  <div className={css.swatch}>
                    <div className={cn(css.swatchBar, graha(p.p1))} />
                    <div className={cn(css.swatchBar, graha(p.p2))} />
                  </div>
                </div>
                {/* Interpretation */}
                <div className={css.paranBody}>
                  <p className={css.paranText}>
                    {paranMeaning(p.p1, p.p2)}
                  </p>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* ── Yogatara parans ────────────────────────────────── */}
      {tab === 'parans' && starParans.length > 0 && (
        <section className={cn(css.section, css.sectionTight)}>
          <div className={css.starsTitle}>✦ {tStars('title')}</div>
          <div className={css.intro}>{tStars('intro')}</div>
          {[...starParans].sort((a, b) => Math.abs(a.lat) - Math.abs(b.lat)).slice(0, 12).map((s, i) => (
            <div key={i} className={css.star}>
              <span className={cn(css.starGlyph, graha(s.grahaId))}>{GLYPHS[s.grahaId]}</span>
              <div className={css.starMain}>
                <div className={css.starRow}>
                  {tStars(s.meridian === 'graha' ? 'rowGraha' : 'rowStar', {
                    planet: planetLabel(s.grahaId), a1: s.angle1, a2: s.angle2,
                    nakshatra: nakshatraName(s.nakshatraIndex, lang, NAKSHATRA_NAMES[s.nakshatraIndex] ?? ''), star: s.star,
                  })}
                </div>
                <div className={css.starBand}>{tParans('band', { lat: hemisphere(s.lat, 'lat') })}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* ── Compare Tab ────────────────────────────────────── */}
      {tab === 'compare' && (
        <AcgComparePanel
          points={comparePoints}
          lines={natalData ?? []}
          parans={parans}
          visible={visiblePlanets}
          profile={profile}
          userPlan={userPlan}
          onAdd={p => onAddCompare?.(p)}
          onRemove={id => onRemoveCompare?.(id)}
          onFocus={p => onFocusPlace?.(p)}
        />
      )}

      {/* ── Couple Tab ─────────────────────────────────────── */}
      {tab === 'couple' && (
        <AcgCouplePanel
          lines={natalData ?? []}
          parans={parans}
          visible={visiblePlanets}
          profile={profile}
          userPlan={userPlan}
          partner={partner}
          extraPlaces={comparePoints}
          onPartner={p => onPartner?.(p)}
          onFocus={p => onFocusPlace?.(p)}
        />
      )}

      {/* ── Guide Tab ──────────────────────────────────────── */}
      {tab === 'guide' && (
        <section className={cn(css.section, css.sectionWide)}>

          {/* Life-area filter */}
          <div>
            <p className={css.vedicNote}>{tGuide('vedicNote')}</p>
            <div className={css.filterLabel}>{tGuide('filter')}</div>
            <div className={css.areas}>
              {([
                ['all',      ''],
                ['career',   ''],
                ['love',     ''],
                ['home',     ''],
                ['identity', '✦'],
              ] as [LifeArea, string][]).map(([a, icon]) => (
                <button
                  key={a}
                  onClick={() => setLifeArea(a)}
                  className={cn(css.toggle, css.area, lifeArea === a && css.toggleOn)}
                >
                  {icon && <span>{icon}</span>}<span>{tGuide(a)}</span>
                </button>
              ))}
            </div>

            {/* Angle description */}
            {lifeArea !== 'all' && (
              <div className={css.angleNote}>
                {tAngles(`${ANGLE_MAP[lifeArea][0]}.desc`)}
              </div>
            )}
          </div>

          {planets.length === 0 ? (
            <EmptyState icon="" message={tGuide('empty')} />
          ) : (
            planets.map(id => (
              <div key={id} className={cn(css.planet, graha(id))}>
                {/* Planet header */}
                <div className={css.planetHead}>
                  <div className={css.planetIcon}>
                    {GLYPHS[id]}
                  </div>
                  <div>
                    <div className={css.planetTitle}>{tGuide('lines', { planet: planetLabel(id) })}</div>
                    <div className={css.planetSub}>
                      {activeAngles.length === 1
                        ? tGuide('angleFocus', { angle: activeAngles[0], label: tAngles(`${activeAngles[0]}.label`) })
                        : tGuide('allAngles')}
                    </div>
                  </div>
                  {/* Color bar accent */}
                  <div className={css.accent} />
                </div>

                {/* Angle boxes; they take the graha colour from the card */}
                <div className={cn(css.angles, activeAngles.length === 1 && css.anglesOne)}>
                  {(['AS', 'MC', 'DS', 'IC'] as const).filter(a => activeAngles.includes(a)).map(angle => (
                    <AngleBox
                      key={angle}
                      angle={angle}
                      label={tAngles(`${angle}.label`)}
                      pending={tGuide('pending')}
                      desc={getAcgInterpretation(id as GrahaId, angle, lang)}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────

function EmptyState({ icon, message }: { icon: string; message: string }) {
  return (
    <div className={css.empty}>
      {icon && <div className={css.emptyIcon}>{icon}</div>}
      {message}
    </div>
  )
}

function AngleBox({ angle, desc, label, pending }: { angle: string; desc?: string; label: string; pending: string }) {
  return (
    <div className={css.angle}>
      <div className={css.angleHead}>
        <span className={css.angleTag}>{angle}</span>
        <span className={css.angleLabel}>{label}</span>
      </div>
      <p className={css.angleText}>{desc ?? pending}</p>
    </div>
  )
}
