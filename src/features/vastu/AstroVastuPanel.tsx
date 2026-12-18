'use client'
import { ApiError, apiFetchResponse } from '@/lib/query/api'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/ui/cn'
import { useMemo, useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { CircleDot, Compass, BookOpen, Gem, Eye, Home, Zap, Lock, Hourglass, Sofa, Ruler } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { MobileBottomNavShell } from '@/components/ui/MobileBottomNavShell'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { Button } from '@/components/ui/primitives/Button'
import { ELEM_ICON } from '@/features/vastu/vastu/tables'
import { analyzeHome, analyzeVastuZones, dashaVastuFocus, entranceVerdict, vastuBearing, ENTRANCE_DIRECTIONS, HOME_ZONES, ROOM_IDS, type EntranceDirection, type HomeRooms, type HomeZone, type RoomId } from '@/lib/engine/astroVastu'
import { HomeMapper } from '@/features/vastu/vastu/HomeMapper'
import { DashaFocusCard } from '@/features/vastu/vastu/DashaFocusCard'
import { AyadiCard } from '@/features/vastu/vastu/AyadiCard'
import { LiveCompass } from '@/features/vastu/vastu/LiveCompass'
import { VastuMuhurtaCard } from '@/features/vastu/vastu/VastuMuhurtaCard'
import { TransitYearCard } from '@/features/vastu/vastu/TransitYearCard'
import { FloorPlanOverlay } from '@/features/vastu/vastu/FloorPlanOverlay'
import { HouseholdView } from '@/features/vastu/vastu/HouseholdView'
import { useVastuText } from '@/features/vastu/vastu/useVastuText'
import { ScoreBar, SectionTitle } from '@/features/vastu/vastu/VastuPanelUi'
import { VastuBhavasTab } from '@/features/vastu/vastu/tabs/VastuBhavasTab'
import { VastuMandalaTab } from '@/features/vastu/vastu/tabs/VastuMandalaTab'
import { VastuDoshasTab } from '@/features/vastu/vastu/tabs/VastuDoshasTab'
import { VastuRoomsTab } from '@/features/vastu/vastu/tabs/VastuRoomsTab'
import { VastuRemediesTab } from '@/features/vastu/vastu/tabs/VastuRemediesTab'
import styles from './AstroVastuPanel.module.css'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const ChakraSelector = dynamic(
  () => import('@/features/chakra/ChakraSelector').then(m => m.ChakraSelector),
  { ssr: false, loading: panelLoading }
)

interface AstroVastuPanelProps {
  chart: ChartOutput
  /** Full tabs / remedies / reports — Gold+ */
  userPlan?: UserPlan
}

const FREE_VASTU_TABS = new Set<string>(['chart', 'compass', 'timing'])


const FACING_STORAGE_KEY = 'vedaansh.vastu.facing'
const ROOMS_STORAGE_KEY = 'vedaansh.vastu.rooms'

/** Keep only known rooms and zones from stored JSON. */
function parseRooms(raw: string | null): HomeRooms {
  if (!raw) return {}
  try {
    const data = JSON.parse(raw) as Record<string, unknown>
    const out: HomeRooms = {}
    for (const id of ROOM_IDS) {
      const zones = data?.[id]
      if (Array.isArray(zones)) {
        const ok = zones.filter((z): z is HomeZone => (HOME_ZONES as readonly string[]).includes(z as string))
        if (ok.length) out[id] = ok
      }
    }
    return out
  } catch {
    return {}
  }
}

type TabId = 'chart' | 'compass' | 'timing' | 'home' | 'build' | 'mandala' | 'doshas' | 'rooms' | 'remedies' | 'bhavas'



/* ══════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ══════════════════════════════════════════════════════════════════ */
export function AstroVastuPanel({ chart, userPlan = 'free' }: AstroVastuPanelProps) {
  const { t, tables, gname, rname, el, dirName } = useVastuText()
  const { grahas } = chart
  const showFull = planMeetsUiGate(userPlan, 'gold')
  const [mode, setMode]               = useState<'8' | '16'>('16')
  const [selectedZone, setSelectedZone]   = useState<string | null>(null)
  const [activeTab, setActiveTab]     = useState<TabId>('compass')
  const [isMobile, setIsMobile]       = useState(false)
  const [isSmall,  setIsSmall]        = useState(false)
  const [isMobileNav, setIsMobileNav] = useState(false)
  const [facing, setFacing]           = useState<EntranceDirection | null>(null)
  const [rooms, setRooms]             = useState<HomeRooms>({})

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FACING_STORAGE_KEY)
      if (saved && (ENTRANCE_DIRECTIONS as readonly string[]).includes(saved)) setFacing(saved as EntranceDirection)
      setRooms(parseRooms(window.localStorage.getItem(ROOMS_STORAGE_KEY)))
    } catch { /* storage unavailable */ }
  }, [])

  const saveRooms = (next: HomeRooms) => {
    setRooms(next)
    try {
      if (Object.keys(next).length) window.localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(next))
      else window.localStorage.removeItem(ROOMS_STORAGE_KEY)
    } catch { /* storage unavailable */ }
  }

  const [exporting, setExporting] = useState(false)

  /** Gold: printable report. The chart is recalculated server-side from meta; home details come from this browser. */
  const exportReport = async () => {
    // Open the window inside the click, before any await: browsers block later popups.
    const w = window.open('', '_blank')
    w?.document.write(`<!doctype html><meta charset="utf-8"><title>${t('export.working')}</title><p style="font:14px system-ui;padding:2rem">${t('export.working')}</p>`)
    setExporting(true)
    const fail = () => { w?.close(); window.alert(t('export.fail')) }
    try {
      let ayadiInput: { length: number; breadth: number; unit: 'ft' | 'm' } | undefined
      try {
        const raw = JSON.parse(window.localStorage.getItem('vedaansh.vastu.ayadi') ?? 'null') as { length?: string; breadth?: string; unit?: string } | null
        const l = Number(raw?.length), b = Number(raw?.breadth)
        if (l > 0 && b > 0) ayadiInput = { length: l, breadth: b, unit: raw?.unit === 'm' ? 'm' : 'ft' }
      } catch { /* no saved size */ }
      const res = await apiFetchResponse('/api/vastu/export', { method: 'POST', json: { meta: chart.meta, home: { facing: facing ?? undefined, rooms, ayadi: ayadiInput } } })
const html = await res.text()
      if (!w || w.closed) {
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
        const a = document.createElement('a')
        a.href = url
        a.download = 'vastu-report.html'
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
        return
      }
      w.document.open()
      w.document.write(html)
      w.document.close()
    } catch {
      fail()
    } finally {
      setExporting(false)
    }
  }

  const addRoom = (room: RoomId, zone: HomeZone) => {
    const cur = rooms[room] ?? []
    if (!cur.includes(zone)) saveRooms({ ...rooms, [room]: [...cur, zone] })
  }
  const roomsAt = (zone: HomeZone) => ROOM_IDS.filter(r => rooms[r]?.includes(zone))

  const toggleRoom = (room: RoomId, zone: HomeZone) => {
    const cur = rooms[room] ?? []
    const zones = cur.includes(zone) ? cur.filter(z => z !== zone) : [...cur, zone]
    const next = { ...rooms }
    if (zones.length) next[room] = zones
    else delete next[room]
    saveRooms(next)
  }

  const chooseFacing = (dir: EntranceDirection) => {
    const next = facing === dir ? null : dir
    setFacing(next)
    try {
      if (next) window.localStorage.setItem(FACING_STORAGE_KEY, next)
      else window.localStorage.removeItem(FACING_STORAGE_KEY)
    } catch { /* storage unavailable */ }
  }

  const selectTab = (id: TabId) => {
    if (!showFull && !FREE_VASTU_TABS.has(id)) return
    setActiveTab(id)
  }

  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < 768)
      setIsSmall(window.innerWidth < 480)
      setIsMobileNav(window.innerWidth < 1024)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    if (!isMobileNav) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeTab, isMobileNav])

  const activeZones = mode === '16' ? tables.zones16 : tables.zones8
  const sectorAngle = mode === '16' ? 22.5 : 45

  /* Zone analysis with scoring ────────────────────────────────── */
  const ascRashi = (chart.lagnas?.ascRashi ?? 1) as number
  const analysis = useMemo(() => {
    const scores = analyzeVastuZones(grahas, ascRashi, activeZones, chart.shadbala)
    return activeZones.map((zone, i) => ({
      ...zone,
      occupants: grahas.filter(g => scores[i].occupantIds.includes(g.id)),
      rulingPlanet: grahas.find(g => g.id === zone.ruling),
      score: scores[i].score,
    }))
  }, [grahas, ascRashi, activeZones, chart.shadbala])

  /** 8-direction scores — dosha signals are read here whatever the compass mode. */
  const zoneScores8 = useMemo(
    () => analyzeVastuZones(grahas, ascRashi, tables.zones8, chart.shadbala),
    [grahas, ascRashi, tables.zones8, chart.shadbala],
  )

  const entrance = facing ? entranceVerdict(facing, zoneScores8, ascRashi) : null
  const moonIdx = grahas.find(g => g.id === 'Mo')?.nakshatraIndex
  const moonNakshatra = typeof moonIdx === 'number' ? moonIdx + 1 : undefined
  const homeFindings = useMemo(() => analyzeHome(rooms, zoneScores8), [rooms, zoneScores8])
  const dashaFocus = useMemo(
    () => dashaVastuFocus(chart.dashas?.vimshottari, zoneScores8),
    [chart.dashas?.vimshottari, zoneScores8],
  )
  const entranceRemedy = entrance ? tables.navagraha.find(n => n.dir === entrance.facing)?.remedy : undefined

  const overallScore  = Math.round(analysis.reduce((a, z) => a + z.score, 0) / analysis.length)
  const bestZone      = [...analysis].sort((a, b) => b.score - a.score)[0]
  const worstZone     = [...analysis].sort((a, b) => a.score - b.score)[0]
  const grade         = overallScore > 78 ? 'A+' : overallScore > 68 ? 'A' : overallScore > 58 ? 'B+' : overallScore > 48 ? 'B' : overallScore > 38 ? 'C' : 'D'
  const gradeColor    = overallScore > 68 ? 'var(--teal)' : overallScore > 50 ? 'var(--gold)' : 'var(--rose)'

  const bestEntrance = useMemo(() => {
    const top = [...analysis].filter(z => ['N','E','W','S'].includes(z.id)).sort((a, b) => b.score - a.score)
    return top[0] || analysis[0]
  }, [analysis])

  const dominantElement = useMemo(() => {
    const counts: Record<string, number> = {}
    analysis.forEach(z => { counts[z.element] = (counts[z.element] || 0) + z.score })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
  }, [analysis])

  /* Positioned planets ────────────────────────────────────────── */
  const positionedPlanets = useMemo(() => {
    const pos = grahas.map(p => ({ ...p, angle: vastuBearing(p.rashi, p.degree, ascRashi) - 90, r: 100 }))
    pos.sort((a, b) => a.angle - b.angle)
    for (let i = 0; i < pos.length; i++) {
      let stack = 0
      for (let j = 0; j < i; j++) {
        const d = Math.abs(pos[i].angle - pos[j].angle)
        if (d < 8 || d > 352) stack++
      }
      pos[i].r += stack * 22
    }
    return pos
  }, [grahas, ascRashi])



  const tabs: { id: TabId; label: string; icon: string }[] = [
    { id: 'chart',    label: t('tabs.chart'),    icon: '' },
    { id: 'compass',  label: t('tabs.compass'),  icon: '' },
    { id: 'timing',   label: t('tabs.timing'),   icon: '' },
    { id: 'home',     label: t('tabs.home'),     icon: '' },
    { id: 'build',    label: t('tabs.build'),    icon: '' },
    { id: 'bhavas',   label: t('tabs.bhavas'),   icon: '' },
    { id: 'mandala',  label: t('tabs.mandala'),  icon: '' },
    { id: 'doshas',   label: t('tabs.doshas'),   icon: '' },
    { id: 'rooms',    label: t('tabs.rooms'),    icon: '' },
    { id: 'remedies', label: t('tabs.remedies'), icon: '' },
  ]

  const mobileTabs = [
    { id: 'chart' as const, icon: CircleDot, label: t('mobile.chart') },
    { id: 'compass' as const, icon: Compass, label: t('mobile.compass') },
    { id: 'timing' as const, icon: Hourglass, label: t('mobile.timing') },
    { id: 'home' as const, icon: Home, label: t('mobile.home') },
    { id: 'build' as const, icon: Ruler, label: t('mobile.build') },
    { id: 'bhavas' as const, icon: BookOpen, label: t('mobile.bhavas') },
    { id: 'mandala' as const, icon: Gem, label: t('mobile.mandala') },
    { id: 'doshas' as const, icon: Eye, label: t('mobile.doshas') },
    { id: 'rooms' as const, icon: Sofa, label: t('mobile.rooms') },
    { id: 'remedies' as const, icon: Zap, label: t('mobile.remedy') },
  ]

  /* ══════════════════════════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════════════════════════ */
  const visibleTabs = showFull ? tabs : tabs.filter(t => FREE_VASTU_TABS.has(t.id))
  const visibleMobileTabs = showFull ? mobileTabs : mobileTabs.filter(t => FREE_VASTU_TABS.has(t.id))

  return (
    <div className={cn('fade-up', styles.root, isMobileNav && styles.rootNav, isMobile && styles.mobile)}>

      {!showFull && (
        <div className={styles.preview}>
          <div className={styles.previewText}>
            <Lock size={14} aria-hidden className={styles.lockIcon} />
            {t('preview.body')}
          </div>
          <Link href="/pricing" className={styles.plainLink}>
            <Button variant="primary" size="sm">{t('preview.plans')}</Button>
          </Link>
        </div>
      )}

      {/* ── HERO HEADER ────────────────────────────────────────── */}
      <section className="vastu-hero-header">
        <div className="vastu-glow-top-right" /><div className="vastu-glow-bottom-left" />

        <div className={styles.heroRow}>
          <div className={styles.heroMain}>
            <div className={styles.titleRow}>
              <div className="vastu-icon-ring"></div>
              <div>
                <div className={styles.kicker}>
                  {t('hero.kicker')}
                </div>
                <h1 className={styles.title}>
                  {t('hero.title')}
                </h1>
              </div>
            </div>
            <p className={styles.heroBody}>
              {t.rich('hero.body', { em: (chunks) => <em>{chunks}</em> })}
            </p>
            <div className={styles.modeSwitch}>
              {(['8', '16'] as const).map(m => (
                <button key={m} onClick={() => { setMode(m); setSelectedZone(null) }} className={cn(styles.modeBtn, mode === m && styles.modeBtnOn)}>
                  {t('hero.kona', { count: m })}
                </button>
              ))}
            </div>
            {showFull && (
              <button type="button" onClick={exportReport} disabled={exporting} className={cn(styles.exportBtn, exporting && styles.exportBusy)}>
                {exporting ? t('export.working') : t('export.button')}
              </button>
            )}
          </div>

          <div className="vastu-grade-card" style={{ borderColor: gradeColor, boxShadow: `0 0 28px ${overallScore > 68 ? 'rgba(78,205,196,0.12)' : overallScore > 50 ? 'rgba(201,168,76,0.12)' : 'rgba(224,123,142,0.12)'}` }}>
            <div className={styles.gradeLabel}>{t('hero.harmony')}</div>
            <div className={styles.gradeValue} style={{ color: gradeColor }}>{grade}</div>
            <div className={styles.gradeScore}>{t('hero.score', { score: overallScore })}</div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className={styles.stats}>
          {[
            { label: t('stats.power'),    value: dirName(bestZone.id),     sub: t('stats.strength', { score: bestZone.score }), color: 'var(--teal)' },
            { label: t('stats.weak'),     value: dirName(worstZone.id),    sub: t('stats.strength', { score: worstZone.score }), color: 'var(--rose)' },
            { label: t('stats.entrance'), value: dirName(bestEntrance.id), sub: bestEntrance.quality.split(',')[0], color: 'var(--gold)' },
            { label: t('stats.element'),  value: ELEM_ICON[dominantElement] + ' ' + el(dominantElement), sub: t('stats.dominant'), color: 'var(--accent)' },
          ].map(s => (
            <div key={s.label} className="vastu-stat-chip" style={{ borderLeftColor: s.color }}>
              <div className={styles.statLabel}>{s.label}</div>
              <div className={styles.statValue} style={{ color: s.color }}>{s.value}</div>
              <div className={styles.statSub}>{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Main door — the entrance the user actually has */}
        <div className={cn('vastu-entrance-card', styles.entrance)}>
          <div className={styles.entranceHead}>
            <div>
              <div className={styles.entranceTitle}>{t('entrance.title')}</div>
              <div className={styles.entranceSub}>{t('entrance.subtitle')}</div>
            </div>
          </div>
          <div role="radiogroup" aria-label={t('entrance.title')} className={styles.facingGroup}>
            {ENTRANCE_DIRECTIONS.map(dir => {
              const on = facing === dir
              return (
                <button
                  key={dir}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => chooseFacing(dir)}
                  className={cn(styles.facingBtn, on && styles.facingBtnOn)}
                >
                  {dirName(dir)}
                </button>
              )
            })}
          </div>
          {entrance && (() => {
            const vc = entrance.band === 'good' ? 'var(--teal)' : entrance.band === 'weak' ? 'var(--rose)' : 'var(--gold)'
            const lagnaArgs = { rashi: rname(ascRashi), dir: dirName(entrance.lagnaDir) }
            return (
              <div aria-live="polite" className={styles.verdict} style={{ borderLeftColor: vc }}>
                <div className={styles.verdictHead} style={{ color: vc }}>{t(`entrance.verdict.${entrance.band}`)} · {entrance.score}%</div>
                <div className={styles.cSoft}>
                  {entrance.matchesLagna ? t('entrance.lagnaMatch', lagnaArgs) : t('entrance.lagnaOther', lagnaArgs)}
                </div>
                {entrance.band === 'weak' && showFull && entranceRemedy && (
                  <div className={styles.verdictRemedy}>{t('entrance.remedy', { remedy: entranceRemedy })}</div>
                )}
              </div>
            )
          })()}
        </div>
      </section>

      {/* ── TAB NAVIGATION ─────────────────────────────────────── */}
      {!isMobileNav && (
        <nav className={styles.tabNav}>
          {visibleTabs.map(tab => (
            <button key={tab.id} onClick={() => selectTab(tab.id)} className={`vastu-tab-btn${activeTab === tab.id ? ' vastu-tab-active' : ''}`}>
              {tab.icon && <span className={styles.tabIcon}>{tab.icon}</span>}
              <span>{tab.label}</span>
            </button>
          ))}
          {!showFull && (
            <span className={styles.moreTabs}>
              <Lock size={12} aria-hidden /> {t('preview.moreTabs')}
            </span>
          )}
        </nav>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: LAGNA CHART
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'chart' && (
        <div className={cn('fade-up', styles.chartTab)}>
          <SectionTitle icon="" title={t('chart.title')} subtitle={t('chart.subtitle')} />
          <div className={styles.center}>
            <ChakraSelector
              ascRashi={chart.lagnas.ascRashi}
              grahas={chart.grahas}
              lagnas={chart.lagnas}
              arudhas={chart.arudhas}
              moonNakIndex={chart.panchang?.nakshatra?.index ?? 0}
              tithiNumber={chart.panchang?.tithi?.number ?? 1}
              showCharaDrishtiControls
              varaNumber={chart.panchang?.vara?.number ?? 0}
              defaultStyle="north"
              size={480}
            />
          </div>

          {/* Planet summary strip */}
          <div className={styles.planetStrip}>
            {chart.grahas
              .filter((g: { id: string }) => !['Ur', 'Ne', 'Pl'].includes(g.id))
              .map((g: { id: string; rashi: number; degree: number; dignity?: string; isRetro?: boolean }) => {
                const dignityColor =
                  g.dignity === 'exalted'      ? 'var(--teal)'  :
                  g.dignity === 'own'           ? 'var(--gold)'  :
                  g.dignity === 'moolatrikona'  ? 'var(--accent)':
                  g.dignity === 'debilitated'   ? 'var(--rose)'  : 'var(--text-secondary)'
                return (
                  <div key={g.id} className={styles.planetCard}>
                    <div className={styles.planetHead}>
                      <span className={styles.planetId} style={{ color: dignityColor }}>
                        {g.id}{g.isRetro ? 'ᴿ' : ''}
                      </span>
                      {g.dignity && (
                        <span className={styles.planetDignity} style={{ color: dignityColor }}>
                          {t(`dignity.short.${g.dignity}`)}
                        </span>
                      )}
                    </div>
                    <div className={styles.planetRashi}>
                      {rname(g.rashi)}
                    </div>
                    <div className={styles.planetDeg}>
                      {g.degree.toFixed(1)}°
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: COMPASS
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'compass' && (
        <div className={cn('fade-up', styles.compassLayout)}>
          {/* SVG Compass */}
          <div className={styles.compassCol}>
            <div className={cn('vastu-compass-container', styles.compassBox)}>
              <svg viewBox="0 0 200 200" className={styles.compassSvg}>
                <defs>
                  <radialGradient id="brahmaGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%"   stopColor="rgba(201,168,76,0.45)" />
                    <stop offset="100%" stopColor="rgba(201,168,76,0)" />
                  </radialGradient>
                  <filter id="segGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                {/* Outer rings */}
                <circle cx="100" cy="100" r="97" fill="none" stroke="var(--border)" strokeWidth="0.4" strokeDasharray="2 3" />
                <circle cx="100" cy="100" r="90" fill="none" stroke="var(--border-soft)" strokeWidth="0.3" />

                {/* Segments */}
                {analysis.map(zone => {
                  const sa = (zone.angle - sectorAngle/2) * Math.PI / 180, ea = (zone.angle + sectorAngle/2) * Math.PI / 180
                  const x1 = 100+89*Math.cos(sa), y1 = 100+89*Math.sin(sa), x2 = 100+89*Math.cos(ea), y2 = 100+89*Math.sin(ea)
                  const col = zone.score > 70 ? 'var(--good)' : zone.score < 40 ? 'var(--bad)' : 'var(--caution)'
                  const active = selectedZone === zone.id
                  return (
                    <path key={zone.id} onClick={() => setSelectedZone(active ? null : zone.id)} className={cn('zone-segment', styles.segment)}
                      d={`M 100 100 L ${x1} ${y1} A 89 89 0 0 1 ${x2} ${y2} Z`}
                      fill={col} stroke={active ? col : 'var(--border)'} strokeWidth={active ? 1.2 : 0.4}
                      style={{ opacity: active ? 0.58 : zone.score > 70 ? 0.2 : zone.score < 40 ? 0.14 : 0.11, filter: active ? 'url(#segGlow)' : 'none' }}
                    />
                  )
                })}

                {/* Labels */}
                {analysis.map(zone => {
                  const angle = zone.angle * Math.PI/180
                  const tx = 100+70*Math.cos(angle), ty = 100+70*Math.sin(angle)
                  const active = selectedZone === zone.id
                  const col = zone.score > 70 ? 'var(--good)' : zone.score < 40 ? 'var(--bad)' : 'var(--caution)'
                  return <text key={'lbl-'+zone.id} x={tx} y={ty} textAnchor="middle" fill={active ? col : 'var(--text-muted)'} fontSize={mode==='16'?3.8:5.5} fontWeight={active?800:500} transform={`rotate(90 ${tx} ${ty})`} className={styles.segLabel}>{zone.id}</text>
                })}

                {/* Score dots */}
                {analysis.map(zone => {
                  const angle = zone.angle * Math.PI/180
                  const tx = 100+93*Math.cos(angle), ty = 100+93*Math.sin(angle)
                  const col = zone.score > 70 ? 'var(--good)' : zone.score < 40 ? 'var(--bad)' : 'var(--caution)'
                  return <circle key={'dot-'+zone.id} cx={tx} cy={ty} r="1.8" fill={col} opacity="0.75" />
                })}

                {/* Brahma Sthana center */}
                <circle cx="100" cy="100" r="20" fill="url(#brahmaGrad)" />
                <circle cx="100" cy="100" r="20" fill="var(--surface-1)" stroke="var(--gold)" strokeWidth="1.2" />
                <text x="100" y="97"  textAnchor="middle" fill="var(--text-gold)" fontSize="4.5" fontWeight="600" transform="rotate(90 100 100)">{t('compass.brahm')}</text>
                <text x="100" y="106" textAnchor="middle" fill="var(--text-muted)" fontSize="3.2"              transform="rotate(90 100 100)">{t('compass.sthan')}</text>
              </svg>

              {/* Planet overlays */}
              {positionedPlanets.map(p => (
                <div key={p.id} title={t('chart.planetTip', { graha: gname(p.id), deg: Math.floor(p.degree), rashi: rname(p.rashi), retro: p.isRetro ? t('chart.retro') : '' })}
                  className={styles.planet}
                  style={{ transform: `rotate(${p.angle}deg) translateX(${isMobile?p.r*0.78:p.r}px)`, background: p.isRetro ? 'rgba(224,123,142,0.18)' : 'var(--surface-4)', borderColor: p.isRetro?'var(--rose)':'var(--gold)', boxShadow: `0 2px 10px rgba(0,0,0,0.5), 0 0 8px ${p.isRetro?'rgba(224,123,142,0.4)':'rgba(201,168,76,0.3)'}` }}>
                  <span style={{ transform: `rotate(${-p.angle}deg)`, color: p.isRetro?'var(--rose)':'var(--text-gold)' }}>{p.id}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Panel */}
          <div className={styles.side}>
            {selectedZone ? (() => {
              const z = analysis.find(z => z.id === selectedZone)!
              const sc = z.score > 70 ? 'var(--teal)' : z.score < 40 ? 'var(--rose)' : 'var(--gold)'
              const ng = tables.navagraha.find(n => n.dir === z.id || n.dir === z.id)
              return (
                <div className={cn('card', styles.zoneDetail)} style={{ border: `1px solid ${sc}`, boxShadow: `0 8px 40px rgba(0,0,0,0.3), 0 0 25px color-mix(in srgb, ${sc} 9%, transparent)` }}>
                  <div className={styles.zdHead}>
                    <div>
                      <div className={styles.zdKicker}>{t('compass.zoneAnalysis')}</div>
                      <h2 className={styles.zdName} style={{ color: sc }}>{z.name}</h2>
                      <div className={styles.zdLine}>
                        {t('compass.elementLine', { icon: ELEM_ICON[z.element] ?? '', element: el(z.element), prana: t(`prana.${z.prana}`) })}
                      </div>
                    </div>
                    <button onClick={() => setSelectedZone(null)} className={styles.closeBtn}>✕</button>
                  </div>

                  <div className={styles.zdEnergy}>
                    <div className={styles.energyRow}>
                      <span className={styles.cMuted}>{t('compass.energy')}</span>
                      <span className={styles.bold} style={{ color: sc }}>{z.score}% — {z.score > 70 ? t('score.high') : z.score < 40 ? t('score.low') : t('score.mid')}</span>
                    </div>
                    <ScoreBar score={z.score} height={10} />
                  </div>

                  <div className={styles.factGrid}>
                    {[
                      { l: t('compass.quality'),    v: z.quality },
                      { l: t('compass.prana'),     v: t('compass.pranaValue', { prana: t(`prana.${z.prana}`) }) },
                      { l: t('compass.element'),    v: `${ELEM_ICON[z.element] ?? ''} ${el(z.element)}` },
                      { l: t('compass.deityLord'), v: gname(z.ruling) },
                    ].map(item => (
                      <div key={item.l} className={styles.fact}>
                        <div className={styles.factLabel}>{item.l}</div>
                        <div className={styles.factValue}>{item.v}</div>
                      </div>
                    ))}
                  </div>

                  {ng && (
                    <div className={styles.navagraha}>
                      <span className={styles.navIcon}></span>
                      <div>
                        <div className={styles.navTitle}>{t('compass.navagrahaLord', { name: ng.name })}</div>
                        <div className={styles.navQual}>{ng.qual}</div>
                        <div className={styles.navMantra}>{t('compass.mantra', { mantra: ng.mantra })}</div>
                      </div>
                    </div>
                  )}

                  <div className={styles.zdStack}>
                    <div>
                      <div className={styles.occLabel}>{t('compass.occupants')}</div>
                      <div className={styles.occList}>
                        {z.occupants.length > 0 ? z.occupants.map(o => <span key={o.id} className="badge badge-accent">{o.id}{o.isRetro?' ℞':''}</span>) : <span className={styles.none}>{t('compass.none')}</span>}
                      </div>
                    </div>
                    <div className={cn(styles.advice, z.score < 50 ? styles.adviceWeak : styles.adviceStrong)}>
                      <strong className={cn(styles.adviceTitle, z.score < 50 ? styles.cRose : styles.cTeal)}>{z.score < 50 ? t('compass.remedyTitle') : t('compass.leverageTitle')}</strong>
                      {z.score < 50
                        ? t('compass.remedyBody', { element: el(z.element), name: z.name, graha: gname(z.ruling), icon: ELEM_ICON[z.element] ?? '' })
                        : t('compass.leverageBody', { quality: z.quality.toLowerCase(), icon: ELEM_ICON[z.element] ?? '', element: el(z.element) })}
                    </div>
                  </div>
                </div>
              )
            })() : (
              <>
                <div className={styles.zoneGrid}>
                  {analysis.map(zone => {
                    const sc = zone.score > 70 ? 'var(--teal)' : zone.score < 40 ? 'var(--rose)' : 'var(--gold)'
                    return (
                      <button key={zone.id} onClick={() => setSelectedZone(zone.id)} className={cn('vastu-zone-card', styles.zoneCard)}>
                        <div className={styles.zoneDot} style={{ background: sc, boxShadow: `0 0 6px ${sc}` }} />
                        <div className={styles.zoneText}>
                          <div className={styles.zoneTop}>
                            <span className={styles.zoneName}>{dirName(zone.id)}</span>
                            <span className={styles.zoneScore} style={{ color: sc }}>{zone.score}%</span>
                          </div>
                          <div className={styles.zoneQuality}>{zone.quality.split(',')[0]}</div>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <p className={styles.hint}>{t('compass.clickHint')}</p>
              </>
            )}

            {/* Axis Conflict (Veedhi Shoola) */}
            <div className={cn('card', styles.axisCard)}>
              <h4 className={styles.axisTitle}>{t('compass.axisTitle')}</h4>
              <div className={styles.axisList}>
                {[['N','S'],['E','W'],['NE','SW'],['SE','NW']].map(([a, b]) => {
                  const za = analysis.find(z => z.id === a), zb = analysis.find(z => z.id === b)
                  if (!za || !zb) return null
                  const conflict = (za.score > 70 && zb.score < 30) || (za.score < 30 && zb.score > 70)
                  return (
                    <div key={a+b} className={cn(styles.axisRow, conflict && styles.axisRowConflict)}>
                      <span className={styles.axisPair}>{dirName(a)} ⟷ {dirName(b)}</span>
                      <span className={cn(styles.axisState, conflict && styles.axisStateConflict)}>{conflict ? t('compass.tension') : t('compass.balanced')}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'compass' && (
        <LiveCompass zones={analysis} sectorAngle={sectorAngle} dirName={dirName} />
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: TIMING — dasha focus and this year's transits
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'timing' && (
        <div className={cn('fade-up', styles.tabStack)}>
          {dashaFocus && <DashaFocusCard focus={dashaFocus} showFull={showFull} dirName={dirName} gname={gname} />}
          <TransitYearCard ascRashi={ascRashi} zoneScores8={zoneScores8} showFull={showFull} dirName={dirName} gname={gname} rname={rname} />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: MY HOME — floor plan, room mapper, household
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'home' && (
        <div className={cn('fade-up', styles.tabStack)}>
          <FloorPlanOverlay zones={analysis} sectorAngle={sectorAngle} dirName={dirName} onMarkRoom={addRoom} roomsAt={roomsAt} />
          <HomeMapper rooms={rooms} findings={homeFindings} onToggle={toggleRoom} onClear={() => saveRooms({})} dirName={dirName} />
          <HouseholdView chart={chart} ownerZones={zoneScores8} platinum={planMeetsUiGate(userPlan, 'platinum')} dirName={dirName} />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: PLOT & BUILD — Ayadi size and building muhurta
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'build' && (
        <div className={cn('fade-up', styles.tabStack)}>
          <AyadiCard birthNakshatra={moonNakshatra} />
          <VastuMuhurtaCard />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: MANDALA
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'mandala' && <VastuMandalaTab chart={chart} isMobile={isMobile} />}

      {/* ══════════════════════════════════════════════════════════
          TAB: DOSHAS
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'doshas' && <VastuDoshasTab chart={chart} analysis={analysis} zoneScores8={zoneScores8} rooms={rooms} facing={facing} />}

      {/* ══════════════════════════════════════════════════════════
          TAB: ROOMS & DESIGN
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'rooms' && <VastuRoomsTab chart={chart} ascRashi={ascRashi} rooms={rooms} facing={facing} />}

      {/* ══════════════════════════════════════════════════════════
          TAB: REMEDIES & YANTRAS
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'remedies' && <VastuRemediesTab chart={chart} analysis={analysis} zoneScores8={zoneScores8} />}

      {/* ══════════════════════════════════════════════════════════
          TAB: BHAVA VASTU (Vedic Astro Vastu Synthesis)
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'bhavas' && <VastuBhavasTab chart={chart} analysis={analysis} ascRashi={ascRashi} isMobile={isMobile} isSmall={isSmall} />}

      {/* ══ PROPERTY SUMMARY ════════════════════════════════════ */}
      {showFull ? (
        <>
          <section className={cn('card-gold', styles.report)}>
            <div className={styles.reportHead}>
              <div>
                <h2 className={styles.reportTitle}>{t('report.title')}</h2>
                <div className={styles.reportSources}>{t('report.sources')}</div>
              </div>
              <div className={cn('badge badge-gold', styles.reportBadge)}>{t('report.grade', { grade })}</div>
            </div>

            <div className={styles.reportGrid}>
              {([
                { key: 'strength', color: 'var(--teal)' },
                { key: 'weakness', color: 'var(--rose)' },
                { key: 'recommendation', color: 'var(--text-gold)' },
              ] as const).map((item, idx) => (
                <div key={item.key} className={cn(styles.reportItem, idx < 2 && styles.reportItemSep)}>
                  <h4 className={styles.reportItemTitle} style={{ color: item.color }}>{t(`report.${item.key}`)}</h4>
                  <p className={styles.reportItemBody}>
                    {item.key === 'strength' && t.rich('report.strengthBody', { zone: bestZone.name, score: bestZone.score, quality: bestZone.quality.split(',')[0].toLowerCase(), b: (chunks) => <b>{chunks}</b> })}
                    {item.key === 'weakness' && t.rich('report.weaknessBody', { zone: worstZone.name, score: worstZone.score, quality: worstZone.quality.split(',')[0].toLowerCase(), b: (chunks) => <b>{chunks}</b> })}
                    {item.key === 'recommendation' && t.rich('report.recommendationBody', { entrance: bestEntrance.name, icon: ELEM_ICON[dominantElement] ?? '', element: el(dominantElement), graha: gname(worstZone.ruling), b: (chunks) => <b>{chunks}</b> })}
                  </p>
                </div>
              ))}
            </div>

            <div className={cn('divider', styles.reportDivider)} />
            <p className={styles.reportFoot}>
              {t('report.footer')}<br/>
              {t('report.footer2')}
            </p>
          </section>

          <div className={styles.disclaimer}>
            {t('report.disclaimer')}
          </div>
        </>
      ) : (
        <div className={styles.unlock}>
          <div className={styles.unlockText}>
            {t.rich('preview.unlock', { grade, b: (chunks) => <strong className={styles.unlockStrong}>{chunks}</strong> })}
          </div>
          <Link href="/pricing" className={styles.plainLink}>
            <Button variant="secondary" size="sm">{t('preview.unlockBtn')}</Button>
          </Link>
        </div>
      )}

      {isMobileNav && (
        <MobileBottomNavShell
          ariaLabel={t('mobile.aria')}
          compact
          tabs={visibleMobileTabs.map(({ id, icon, label }) => ({
            id,
            icon,
            label,
            active: activeTab === id,
            onClick: () => selectTab(id),
          }))}
        />
      )}
    </div>
  )
}
