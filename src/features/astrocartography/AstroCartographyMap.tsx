'use client'
// @refresh reset — Leaflet cannot reattach to a container React keeps across Fast Refresh.
import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { useQuery } from '@tanstack/react-query'
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, ZoomControl, useMapEvents, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { cn } from '@/lib/ui/cn'
import css from './AstroCartographyMap.module.css'
import type { GrahaId, UserPlan } from '@/types/astrology'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { grahaName, nakshatraName } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { apiFetch } from '@/lib/query/api'
import { searchAtlas, type AtlasPlace } from '@/lib/query/atlas'
import { scoreLocation } from '@/lib/engine/acgProximity'
import { scoreLocationForChart, type AcgChartProfile } from '@/lib/engine/acgChartProfile'
import { localSpaceLine } from '@/lib/engine/acgRelocation'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { ACG_COLORS, ACG_GLYPHS, ACG_NAMES, ACG_PLANETS } from '@/features/astrocartography/acgPalette'
import { AcgPlaceDrawer } from '@/features/astrocartography/AcgPlaceDrawer'
import { AcgHeatmapLayer } from '@/features/astrocartography/AcgHeatmapLayer'
import type {
  ACGDataBundle, ACGLineData, ACGNatalInfo, ACGParan, ACGPartner, ACGStarParan, ComparePoint, MapLayerId,
} from '@/features/astrocartography/acgTypes'

const ESRI_CANVAS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
const ESRI_ATTRIBUTION = 'Powered by <a href="https://www.esri.com/">Esri</a> &middot; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
// Optional basemap override (e.g. a keyed Esri or CARTO URL). When set, it replaces the default
// Esri Canvas base and label layers. {z}/{x}/{y} placeholders as in Leaflet.
const CUSTOM_TILES = {
  light: process.env.NEXT_PUBLIC_ACG_TILE_URL_LIGHT,
  dark: process.env.NEXT_PUBLIC_ACG_TILE_URL_DARK,
  attribution: process.env.NEXT_PUBLIC_ACG_TILE_ATTRIBUTION,
}
const COLORS = ACG_COLORS
const GLYPHS = ACG_GLYPHS
const NAMES = ACG_NAMES
const PARTNER_COLOR = '#7c3aed'
const THEMES = [
  { id: 'all', icon: '', planets: ACG_PLANETS },
  { id: 'wealth', icon: '', planets: ['Ju', 'Ve', 'Me'] },
  { id: 'love', icon: '', planets: ['Ve', 'Mo'] },
  { id: 'career', icon: '', planets: ['Su', 'Ma', 'Ju'] },
  { id: 'spirit', icon: '', planets: ['Mo', 'Ju', 'Sa', 'Ke'] },
]
const ALL_PLANETS = ACG_PLANETS
const LAYERS: MapLayerId[] = ['heatmap', 'aspects', 'localSpace', 'paranBands', 'stars', 'partner']

interface Props {
  jd: number
  birthCoords?: [number, number]
  natal: ACGNatalInfo
  profile: AcgChartProfile | null
  userPlan: UserPlan
  partner?: ACGPartner | null
  focusPoint?: ComparePoint | null
  onDataChange?: (d: ACGDataBundle) => void
  onAddCompare?: (p: ComparePoint) => void
}

interface SelectedPlace { point: [number, number]; label?: string }

// ─── Sub-components ───────────────────────────────────────────────────────────

// Theme and mobile styling come from the map root's .dark / .mobile classes.
function CitySearch({ onSelect }: { onSelect: (lat: number, lng: number, label: string) => void }) {
  const tMap = useTranslations('acg.map')
  const [q, setQ] = useState('')
  const [results, setResults] = useState<AtlasPlace[]>([])
  const [open, setOpen] = useState(false)
  const map = useMap()

  const search = async (val: string) => {
    setQ(val)
    if (val.length < 2) { setResults([]); return }
    try {
      setResults(await searchAtlas(val))
    } catch { /* search is best effort */ }
  }

  const clear = () => { setQ(''); setResults([]); setOpen(false) }

  return (
    <div className={css.search}>
      <div className={css.searchBox}>
        <span className={css.searchIcon}></span>
        <input
          value={q}
          onChange={e => search(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          placeholder={tMap('searchPlaceholder')}
          className={css.searchInput}
        />
        {q && (
          <button onClick={clear} className={css.searchClear}>✕</button>
        )}
      </div>
      {open && results.length > 0 && (
        <div className={css.results}>
          {results.map((r, i) => {
            const label = `${r.name}${r.admin1 ? `, ${r.admin1}` : ''}${r.country ? `, ${r.country}` : ''}`
            return (
              <div
                key={i}
                onMouseDown={() => {
                  map.flyTo([r.latitude, r.longitude], 6, { animate: true, duration: 1.2 })
                  onSelect(r.latitude, r.longitude, label)
                  setOpen(false)
                  setQ(label)
                }}
                className={css.result}
              >
                <span>{r.name}{r.admin1 ? `, ${r.admin1}` : ''}</span>
                <span className={css.resultCountry}>{r.country}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ClickHandler({ onClick }: { onClick: (lat: number, lng: number) => void }) {
  useMapEvents({ click(e) { if (e?.latlng) onClick(e.latlng.lat, L.Util.wrapNum(e.latlng.lng, [-180, 180], true)) } })
  return null
}

function MapController({ mapRef }: { mapRef: React.MutableRefObject<L.Map | null> }) {
  const map = useMap()
  useEffect(() => {
    mapRef.current = map
    // The container can change size after mount (sidebars, viewport); keep tiles in step.
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(map.getContainer())
    // Leaflet can measure the container before layout settles; measure again once it has.
    const raf = requestAnimationFrame(() => map.invalidateSize())
    const late = setTimeout(() => map.invalidateSize(), 300)
    return () => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(late); mapRef.current = null }
  }, [map, mapRef])
  return null
}

const getGlyphIcon = (glyph: string, color: string, ring = false) => L.divIcon({
  html: `<div style="color:${color};font-size:1.05rem;text-shadow:0 0 8px ${color}99,0 0 18px ${color}44;line-height:1;user-select:none;${ring ? `border:1.5px solid ${color};border-radius:50%;padding:2px 4px;background:rgba(124,58,237,0.12);` : ''}">${glyph}</div>`,
  className: 'acg-glyph-icon',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

const starIcon = L.divIcon({
  html: '<div style="color:#eab308;font-size:0.8rem;line-height:1;text-shadow:0 0 4px rgba(0,0,0,0.5);user-select:none;">✦</div>',
  className: 'acg-glyph-icon',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
})

// ─── Main Component ───────────────────────────────────────────────────────────

const EMPTY_LINES: ACGLineData[] = []
const EMPTY_PARANS: ACGParan[] = []
const EMPTY_STAR_PARANS: ACGStarParan[] = []

export default function AstroCartographyMap({ jd: natalJd, birthCoords, natal, profile, userPlan, partner, focusPoint, onDataChange, onAddCompare }: Props) {
  const { lang } = useLang()
  const tMap = useTranslations('acg.map')
  const tLayers = useTranslations('acg.layers')
  const tThemes = useTranslations('acg.themes')
  const tPlanetThemes = useTranslations('acg.planetThemes')
  const planetLabel = (id: string) => grahaName(id as GrahaId, lang, NAMES[id] ?? id)
  const gold = planMeetsUiGate(userPlan, 'gold')
  const [mapReady, setMapReady]       = useState(false)
  const [mapSessionKey]               = useState(() => `acg-${Date.now()}-${Math.random().toString(36).slice(2)}`)
  const [visiblePlanets, setVisiblePlanets] = useState<Set<GrahaId>>(new Set(['Su', 'Mo', 'Ju', 'Ve']))
  const [viewMode, setViewMode]       = useState<'natal' | 'transit' | 'both'>('natal')
  const [mapTheme, setMapTheme]       = useState<'dark' | 'light'>('light')
  const [showSidebar, setShowSidebar] = useState(false)
  const [selected, setSelected]       = useState<SelectedPlace | null>(null)
  const [isMobile, setIsMobile]       = useState(false)
  const [lineStyle, setLineStyle]     = useState<'vivid' | 'subtle'>('vivid')
  const [activeTheme, setActiveTheme] = useState('all')
  const [layers, setLayers]           = useState<Set<MapLayerId>>(new Set(['partner']))
  const mapRef = useRef<L.Map | null>(null)
  const birthLat = birthCoords?.[0]
  const birthLng = birthCoords?.[1]

  useEffect(() => { setMapReady(true) }, [])

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    const sync = () => {
      const t = document.documentElement.getAttribute('data-theme') || 'classic'
      setMapTheme(t === 'dark' ? 'dark' : 'light')
    }
    sync()
    const obs = new MutationObserver(sync)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => obs.disconnect()
  }, [])

  // ── Data: natal lines and transits drawn in the natal frame (cyclocartography) ──
  // Natal lines (with parans and star parans) and today's transit lines in the natal frame.
  // A failed request leaves that layer empty; the map still shows.
  const hasCoords = birthLat !== undefined && birthLng !== undefined
  const natalQuery = useQuery({
    queryKey: ['acg', 'natal', natalJd, birthLat ?? null, birthLng ?? null] as const,
    queryFn: () => apiFetch<{ lines: ACGLineData[]; parans: ACGParan[]; starParans?: ACGStarParan[] }>(
      `/api/chart/astrocartography?jd=${natalJd}${hasCoords ? `&lat=${birthLat}&lng=${birthLng}` : ''}&stars=1`,
    ),
  })
  const [transitJd] = useState(() => (Date.now() / 86400000) + 2440587.5)
  const transitQuery = useQuery({
    queryKey: ['acg', 'transit', transitJd, natalJd] as const,
    queryFn: () => apiFetch<{ lines: ACGLineData[] }>(`/api/chart/astrocartography?jd=${transitJd}&frameJd=${natalJd}`),
  })
  const natalData = natalQuery.data?.lines ?? EMPTY_LINES
  const natalParans = natalQuery.data?.parans ?? EMPTY_PARANS
  const starParans = natalQuery.data?.starParans ?? EMPTY_STAR_PARANS
  const transitData = transitQuery.data?.lines ?? EMPTY_LINES
  const loading = natalQuery.isPending || transitQuery.isPending

  // ── Propagate data up ──
  useEffect(() => {
    onDataChange?.({
      visible: visiblePlanets,
      parans: natalParans.filter(p => visiblePlanets.has(p.p1) && visiblePlanets.has(p.p2)),
      starParans: starParans.filter(p => visiblePlanets.has(p.grahaId)),
      natal: natalData,
    })
  }, [visiblePlanets, natalParans, starParans, natalData, onDataChange])

  // ── Fly to a place picked elsewhere (compare list) ──
  useEffect(() => {
    if (!focusPoint) return
    mapRef.current?.flyTo([focusPoint.lat, focusPoint.lng], 5, { animate: true, duration: 1.2 })
    setSelected({ point: [focusPoint.lat, focusPoint.lng], label: focusPoint.label })
  }, [focusPoint])

  const handleMapClick = useCallback((lat: number, lng: number, label?: string) => {
    setSelected({ point: [lat, lng], label })
  }, [])

  const togglePlanet = useCallback((id: GrahaId) => {
    setActiveTheme('custom')
    setVisiblePlanets(prev => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }, [])

  const applyTheme = useCallback((t: typeof THEMES[0]) => {
    setActiveTheme(t.id)
    setVisiblePlanets(new Set(t.planets as GrahaId[]))
  }, [])

  const focusDasha = useCallback(() => {
    if (!profile) return
    const ids = [profile.mahaLord, profile.antarLord].filter(Boolean) as GrahaId[]
    if (ids.length === 0) return
    setActiveTheme('dasha')
    setVisiblePlanets(new Set(ids))
  }, [profile])

  const toggleLayer = (id: MapLayerId) => setLayers(prev => {
    const n = new Set(prev)
    if (n.has(id)) n.delete(id); else n.add(id)
    return n
  })

  const isDark   = mapTheme === 'dark'
  const opacity  = lineStyle === 'vivid' ? 0.9 : 0.45
  const showMap  = mapReady && !loading
  const drawerLines = viewMode === 'transit' ? transitData : natalData
  const visibleParans = (viewMode === 'transit' ? [] : natalParans).filter(p => visiblePlanets.has(p.p1) && visiblePlanets.has(p.p2))
  // On the map, only crossings on the graha's own meridian lines: beads along MC/IC that stay readable.
  // The Crossings tab lists the rest.
  const visibleStarParans = layers.has('stars') && viewMode !== 'transit'
    ? starParans.filter(p => visiblePlanets.has(p.grahaId) && p.meridian === 'graha' && Math.abs(p.lat) <= 66)
    : []
  const dashaWeight = (id: GrahaId) => {
    const role = profile?.grahas[id]?.dashaRole
    return role === 'maha' || role === 'both' ? 1.6 : role === 'antar' ? 1.3 : 1
  }

  // Heatmap score: chart-weighted (signed) for Gold, raw activation otherwise.
  const heatmapScore = useMemo(() => {
    const vis = visiblePlanets
    if (gold && profile) return (lat: number, lng: number) => scoreLocationForChart(lat, lng, natalData, [], profile, { grahas: vis }).net
    return (lat: number, lng: number) => scoreLocation(lat, lng, natalData, [], { grahas: vis }).score
  }, [gold, profile, natalData, visiblePlanets])
  const heatmapKey = `${natalData.length}-${[...visiblePlanets].sort().join('')}-${gold && profile ? 'w' : 'n'}`

  const localSpace = useMemo(() => {
    if (!layers.has('localSpace') || birthLat === undefined || birthLng === undefined) return []
    return natalData.filter(p => visiblePlanets.has(p.grahaId)).map(p => ({ id: p.grahaId, segs: localSpaceLine(birthLat, birthLng, p.localSpaceBearing) }))
  }, [layers, birthLat, birthLng, natalData, visiblePlanets])

  const sidebarDashaChip = (id: GrahaId) => {
    const role = profile?.grahas[id]?.dashaRole
    if (!role) return null
    return (
      <span className={css.dashaChip}>
        {role === 'antar' ? tMap('adShort') : tMap('mdShort')}
      </span>
    )
  }

  return (
    <div className={cn(css.root, isDark && css.dark, isMobile && css.mobile)}>

      {/* ── Top Control Bar ─────────────────────────────────────── */}
      <div className={css.bar}>
        <div className={css.modes}>
          {(['natal', 'transit', 'both'] as const).map(m => {
            const active = viewMode === m
            const activeColor = m === 'natal' ? 'var(--gold)' : m === 'transit' ? '#22c55e' : '#3b82f6'
            return (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                aria-pressed={active}
                className={cn(css.modeBtn, active && css.modeOn)}
                style={active ? { background: activeColor } : undefined}
              >
                {tMap(m === 'both' ? 'overlay' : m)}
              </button>
            )
          })}
        </div>

        <div className={css.themes}>
          {profile && (profile.mahaLord || profile.antarLord) && (
            <button
              onClick={focusDasha}
              title={tMap('dashaFocusTitle')}
              className={cn(css.themeBtn, activeTheme === 'dasha' && css.dashaOn)}
            >
              <span></span><span>{tMap('dashaFocus')}</span>
            </button>
          )}
          {THEMES.map(theme => {
            const active = activeTheme === theme.id
            return (
              <button key={theme.id} onClick={() => applyTheme(theme)} className={cn(css.themeBtn, css.themeAnim, active && css.themeOn)}>
                {theme.icon && <span>{theme.icon}</span>}<span>{tThemes(theme.id)}</span>
              </button>
            )
          })}
        </div>

        <button
          onClick={() => setLineStyle(s => s === 'vivid' ? 'subtle' : 'vivid')}
          title={tMap('lineOpacityTitle')}
          className={css.lineBtn}
        >
          {lineStyle === 'vivid' ? tMap('vivid') : tMap('subtle')}
        </button>
      </div>

      {/* ── Map + Overlays ──────────────────────────────────────── */}
      <div className={css.stage}>
        {isMobile && (
          <button
            onClick={() => setShowSidebar(s => !s)}
            aria-label={tMap('layersTitle')}
            className={css.layersFab}
          >
            {showSidebar ? '✕' : ''}
          </button>
        )}

        {/* ── Planet Sidebar ── */}
        <div className={cn(css.sidebar, showSidebar && css.sidebarOpen)}>
          <div className={css.sideHead}>
            <div className={css.sideTitle}>{tMap('layersTitle')}</div>
            <div className={css.sideCount}>{tMap('activeCount', { n: visiblePlanets.size, total: ALL_PLANETS.length })}</div>
          </div>

          <div className={css.lineKey}>
            {[
              { type: 'MC', desc: 'midheaven', dash: false },
              { type: 'IC', desc: 'nadir', dash: true },
              { type: 'AS', desc: 'ascendant', dash: false },
              { type: 'DS', desc: 'descendant', dash: true },
            ].map(({ type, desc, dash }) => (
              <div key={type} className={css.lineKeyItem}>
                <svg width="18" height="6" viewBox="0 0 18 6" className={css.noShrink}>
                  <line x1="0" y1="3" x2="18" y2="3" stroke={isDark ? '#888' : '#bbb'} strokeWidth="1.5" strokeDasharray={dash ? '4 3' : undefined} />
                </svg>
                <span className={css.strong}>{type}</span>
                <span className={css.dim}>{tMap(desc)}</span>
              </div>
            ))}
          </div>

          <div className={css.planets}>
            {ALL_PLANETS.map(id => {
              const active = visiblePlanets.has(id)
              return (
                <button
                  key={id}
                  onClick={() => togglePlanet(id)}
                  className={cn(css.planetBtn, active && css.planetOn)}
                  style={active ? { background: `${COLORS[id]}12`, borderColor: `${COLORS[id]}35` } : undefined}
                >
                  <span
                    className={css.glyph}
                    style={active ? { color: COLORS[id], filter: `drop-shadow(0 0 5px ${COLORS[id]}80)` } : undefined}
                  >
                    {GLYPHS[id]}
                  </span>
                  <div className={css.planetText}>
                    <div className={css.planetName}>{planetLabel(id)}</div>
                    {active && <div className={css.planetTheme} style={{ color: COLORS[id] }}>{tPlanetThemes(id)}</div>}
                  </div>
                  {sidebarDashaChip(id)}
                  {active && <div className={css.planetDot} style={{ background: COLORS[id], boxShadow: `0 0 6px ${COLORS[id]}` }} />}
                </button>
              )
            })}
          </div>

          {/* Extra layers */}
          <div className={css.extra}>
            <div className={css.extraTitle}>{tLayers('title')}</div>
            {LAYERS.filter(id => id !== 'partner' || partner).map(id => (
              <label key={id} className={css.layer}>
                <input type="checkbox" checked={layers.has(id)} onChange={() => toggleLayer(id)} />
                <span>{tLayers(id)}</span>
              </label>
            ))}
          </div>

          {birthCoords && (
            <div className={css.flyWrap}>
              <button
                onClick={() => mapRef.current?.flyTo(birthCoords, 4, { animate: true, duration: 1.5 })}
                className={css.flyBtn}
              >
                {tMap('flyToBirth')}
              </button>
            </div>
          )}
        </div>

        {/* ── Place drawer ── */}
        {selected && (
          <AcgPlaceDrawer
            point={selected.point}
            label={selected.label}
            natalJd={natalJd}
            lines={drawerLines}
            visible={visiblePlanets}
            natal={natal}
            profile={profile}
            userPlan={userPlan}
            isDark={isDark}
            isMobile={isMobile}
            onClose={() => setSelected(null)}
            onAddCompare={onAddCompare}
          />
        )}

        {!showMap && (
          <div className={css.loader}>
            <VedaanshLoader size={48} message={tMap('loading')} />
          </div>
        )}

        {showMap && (
        <MapContainer key={mapSessionKey} center={birthCoords ?? [20, 0]} zoom={2} zoomControl={false} worldCopyJump className={css.map}>
          <MapController mapRef={mapRef} />
          <CitySearch onSelect={handleMapClick} />
          <ClickHandler onClick={handleMapClick} />
          <ZoomControl position="bottomright" />

          {CUSTOM_TILES.light ? (
            <TileLayer
              url={(isDark ? CUSTOM_TILES.dark : undefined) ?? CUSTOM_TILES.light}
              attribution={CUSTOM_TILES.attribution ?? ''}
            />
          ) : (
            <>
              {/* Esri Canvas basemap: keyless, light and dark variants. CARTO now watermarks keyless tiles. */}
              <TileLayer
                url={`${ESRI_CANVAS}/${isDark ? 'World_Dark_Gray_Base' : 'World_Light_Gray_Base'}/MapServer/tile/{z}/{y}/{x}`}
                maxNativeZoom={16}
                attribution={ESRI_ATTRIBUTION}
              />
              <TileLayer
                url={`${ESRI_CANVAS}/${isDark ? 'World_Dark_Gray_Reference' : 'World_Light_Gray_Reference'}/MapServer/tile/{z}/{y}/{x}`}
                maxNativeZoom={16}
              />
            </>
          )}

          {layers.has('heatmap') && natalData.length > 0 && (
            <AcgHeatmapLayer score={heatmapScore} signed={gold && !!profile} depsKey={heatmapKey} />
          )}

          {/* ── Natal Lines (current dasha lords drawn heavier) ── */}
          {(viewMode === 'natal' || viewMode === 'both') && natalData.filter(p => visiblePlanets.has(p.grahaId)).map(p => {
            const w = dashaWeight(p.grahaId)
            return (
              <React.Fragment key={`n-${p.grahaId}`}>
                <Polyline positions={[[-85, p.mcLine], [85, p.mcLine]]} pathOptions={{ color: COLORS[p.grahaId], weight: 2.5 * w, opacity }}>
                  <Tooltip sticky className="acg-tt">{tMap('tooltipMc', { glyph: GLYPHS[p.grahaId], planet: planetLabel(p.grahaId) })}</Tooltip>
                </Polyline>
                <Polyline positions={[[-85, p.icLine], [85, p.icLine]]} pathOptions={{ color: COLORS[p.grahaId], weight: 1.5 * w, opacity: opacity * 0.65, dashArray: '7 11' }}>
                  <Tooltip sticky className="acg-tt">{tMap('tooltipIc', { glyph: GLYPHS[p.grahaId], planet: planetLabel(p.grahaId) })}</Tooltip>
                </Polyline>
                {p.asCurve.map((seg, i) => (
                  <Polyline key={`as-${i}`} positions={seg} pathOptions={{ color: COLORS[p.grahaId], weight: 2.5 * w, opacity }}>
                    {i === 0 && <Tooltip sticky className="acg-tt">{tMap('tooltipAs', { glyph: GLYPHS[p.grahaId], planet: planetLabel(p.grahaId) })}</Tooltip>}
                  </Polyline>
                ))}
                {p.dsCurve.map((seg, i) => (
                  <Polyline key={`ds-${i}`} positions={seg} pathOptions={{ color: COLORS[p.grahaId], weight: 1.5 * w, opacity: opacity * 0.65, dashArray: '5 9' }}>
                    {i === 0 && <Tooltip sticky className="acg-tt">{tMap('tooltipDs', { glyph: GLYPHS[p.grahaId], planet: planetLabel(p.grahaId) })}</Tooltip>}
                  </Polyline>
                ))}
                {layers.has('aspects') && p.aspects.map((a, i) => (
                  <Polyline key={`asp-${i}`} positions={[[-85, a.lon], [85, a.lon]]} pathOptions={{ color: COLORS[p.grahaId], weight: 1.2, opacity: opacity * 0.5, dashArray: '1 6' }}>
                    <Tooltip sticky className="acg-tt">{tLayers('drishtiTooltip', { planet: planetLabel(p.grahaId), n: a.house })}</Tooltip>
                  </Polyline>
                ))}
                <Marker position={[73, p.mcLine]} icon={getGlyphIcon(GLYPHS[p.grahaId], COLORS[p.grahaId], w > 1)} />
              </React.Fragment>
            )
          })}

          {/* ── Transit lines (cyclocartography: today's sky in the natal frame) ── */}
          {(viewMode === 'transit' || viewMode === 'both') && transitData.filter(p => visiblePlanets.has(p.grahaId)).map(p => (
            <React.Fragment key={`t-${p.grahaId}`}>
              <Polyline positions={[[-85, p.mcLine], [85, p.mcLine]]} pathOptions={{ color: COLORS[p.grahaId], weight: 1.5, opacity: opacity * 0.55, dashArray: '10 16' }}>
                <Tooltip sticky className="acg-tt">{tMap('transitMc', { planet: planetLabel(p.grahaId) })}</Tooltip>
              </Polyline>
              <Polyline positions={[[-85, p.icLine], [85, p.icLine]]} pathOptions={{ color: COLORS[p.grahaId], weight: 1, opacity: opacity * 0.4, dashArray: '4 14' }}>
                <Tooltip sticky className="acg-tt">{tMap('transitIc', { planet: planetLabel(p.grahaId) })}</Tooltip>
              </Polyline>
              {p.asCurve.map((seg, i) => (
                <Polyline key={`tas-${i}`} positions={seg} pathOptions={{ color: COLORS[p.grahaId], weight: 1.5, opacity: opacity * 0.55, dashArray: '10 16' }}>
                  {i === 0 && <Tooltip sticky className="acg-tt">{tMap('transitAs', { planet: planetLabel(p.grahaId) })}</Tooltip>}
                </Polyline>
              ))}
              {p.dsCurve.map((seg, i) => (
                <Polyline key={`tds-${i}`} positions={seg} pathOptions={{ color: COLORS[p.grahaId], weight: 1, opacity: opacity * 0.4, dashArray: '4 14' }}>
                  {i === 0 && <Tooltip sticky className="acg-tt">{tMap('transitDs', { planet: planetLabel(p.grahaId) })}</Tooltip>}
                </Polyline>
              ))}
            </React.Fragment>
          ))}

          {/* ── Partner lines ── */}
          {partner && layers.has('partner') && partner.lines.filter(p => visiblePlanets.has(p.grahaId)).map(p => (
            <React.Fragment key={`p-${p.grahaId}`}>
              <Polyline positions={[[-85, p.mcLine], [85, p.mcLine]]} pathOptions={{ color: PARTNER_COLOR, weight: 2, opacity: opacity * 0.8, dashArray: '2 6' }}>
                <Tooltip sticky className="acg-tt">{tMap('partnerLine', { name: partner.name, planet: planetLabel(p.grahaId), line: 'MC' })}</Tooltip>
              </Polyline>
              <Polyline positions={[[-85, p.icLine], [85, p.icLine]]} pathOptions={{ color: PARTNER_COLOR, weight: 1.2, opacity: opacity * 0.55, dashArray: '2 6' }}>
                <Tooltip sticky className="acg-tt">{tMap('partnerLine', { name: partner.name, planet: planetLabel(p.grahaId), line: 'IC' })}</Tooltip>
              </Polyline>
              {p.asCurve.map((seg, i) => (
                <Polyline key={`pas-${i}`} positions={seg} pathOptions={{ color: PARTNER_COLOR, weight: 2, opacity: opacity * 0.8, dashArray: '2 6' }}>
                  {i === 0 && <Tooltip sticky className="acg-tt">{tMap('partnerLine', { name: partner.name, planet: planetLabel(p.grahaId), line: 'AS' })}</Tooltip>}
                </Polyline>
              ))}
              {p.dsCurve.map((seg, i) => (
                <Polyline key={`pds-${i}`} positions={seg} pathOptions={{ color: PARTNER_COLOR, weight: 1.2, opacity: opacity * 0.55, dashArray: '2 6' }}>
                  {i === 0 && <Tooltip sticky className="acg-tt">{tMap('partnerLine', { name: partner.name, planet: planetLabel(p.grahaId), line: 'DS' })}</Tooltip>}
                </Polyline>
              ))}
              <Marker position={[69, p.mcLine]} icon={getGlyphIcon(GLYPHS[p.grahaId], PARTNER_COLOR)} />
            </React.Fragment>
          ))}

          {/* ── Local space lines from the birth place ── */}
          {localSpace.map(ls => ls.segs.map((seg, i) => (
            <Polyline key={`ls-${ls.id}-${i}`} positions={seg} pathOptions={{ color: COLORS[ls.id], weight: 1.5, opacity: opacity * 0.7, dashArray: '12 4 2 4' }}>
              {i === 0 && <Tooltip sticky className="acg-tt">{tLayers('localSpaceTooltip', { planet: planetLabel(ls.id) })}</Tooltip>}
            </Polyline>
          )))}

          {/* ── Paran latitude bands ── */}
          {layers.has('paranBands') && visibleParans.map((pa, i) => (
            <Polyline key={`pb-${i}`} positions={[[pa.lat, -180], [pa.lat, 180]]} pathOptions={{ color: COLORS[pa.p2], weight: 1, opacity: opacity * 0.4, dashArray: '2 8' }}>
              <Tooltip sticky className="acg-tt">{tLayers('bandTooltip', { p1: planetLabel(pa.p1), p2: planetLabel(pa.p2) })}</Tooltip>
            </Polyline>
          ))}

          {/* ── Paran crossings ── */}
          {visibleParans.map((pa, i) => (
            <CircleMarker key={`pa-${i}`} center={[pa.lat, pa.lon]} radius={4} pathOptions={{ color: COLORS[pa.p1], fillColor: COLORS[pa.p2], fillOpacity: 0.9, weight: 2 }}>
              <Tooltip className="acg-tt">{tMap('paranTooltip', { p1: planetLabel(pa.p1), a1: pa.angle1, p2: planetLabel(pa.p2), a2: pa.angle2 })}</Tooltip>
            </CircleMarker>
          ))}

          {/* ── Yogatara parans ── */}
          {visibleStarParans.map((s, i) => (
            <Marker key={`sp-${i}`} position={[s.lat, s.lon]} icon={starIcon}>
              <Tooltip className="acg-tt">
                {tLayers(s.meridian === 'graha' ? 'starParanGraha' : 'starParanStar', {
                  planet: planetLabel(s.grahaId), a1: s.angle1, a2: s.angle2,
                  nakshatra: nakshatraName(s.nakshatraIndex, lang, NAKSHATRA_NAMES[s.nakshatraIndex] ?? ''), star: s.star,
                })}
              </Tooltip>
            </Marker>
          ))}

          {birthCoords && (
            <CircleMarker center={birthCoords} radius={7} pathOptions={{ color: '#FFD700', fillColor: '#fff', fillOpacity: 1, weight: 2.5 }}>
              <Tooltip direction="top" permanent className="acg-tt acg-tt-birth">{tMap('birth')}</Tooltip>
            </CircleMarker>
          )}

          {selected && (
            <CircleMarker center={selected.point} radius={6} pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.85, weight: 2 }}>
              <Tooltip direction="top" permanent className="acg-tt acg-tt-sel">{tMap('selected')}</Tooltip>
            </CircleMarker>
          )}
        </MapContainer>
        )}

        {showMap && !selected && (
        <div className={css.legend}>
          {[
            { key: 'legendMc', dash: false, w: 2.5 },
            { key: 'legendIc', dash: true, w: 1.5 },
            { key: 'legendAs', dash: false, w: 2.5 },
            { key: 'legendDs', dash: true, w: 1.5 },
          ].map(({ key, dash, w }) => (
            <div key={key} className={css.legendItem}>
              <svg width="18" height="8" viewBox="0 0 18 8">
                <line x1="0" y1="4" x2="18" y2="4" stroke={isDark ? '#aaa' : '#777'} strokeWidth={w} strokeDasharray={dash ? '4 3' : undefined} />
              </svg>
              <span>{tMap(key)}</span>
            </div>
          ))}
        </div>
        )}

        {/* What transit mode draws */}
        {showMap && viewMode !== 'natal' && (
          <div className={css.hint}>
            {tMap('transitHint')}
          </div>
        )}
      </div>

      <style>{`
        .acg-tt {
          font-size: 0.76rem !important;
          font-weight: 600 !important;
          border-radius: 8px !important;
          padding: 4px 10px !important;
          white-space: nowrap !important;
          border: none !important;
          box-shadow: 0 4px 16px rgba(0,0,0,0.25) !important;
        }
        .acg-tt-birth, .acg-tt-sel {
          font-size: 0.65rem !important;
          padding: 2px 7px !important;
          font-weight: 700 !important;
        }
        .acg-glyph-icon {
          background: none !important;
          border: none !important;
        }
        .acg-heatmap { pointer-events: none; }
      `}</style>
    </div>
  )
}
