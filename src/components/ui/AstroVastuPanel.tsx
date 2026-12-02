'use client'
import { Link } from '@/i18n/navigation'
import { interactiveTransition } from '@/lib/ui/transitions'
import { useMemo, useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { CircleDot, Compass, BookOpen, Gem, Eye, Home, Zap, Lock, Hourglass, Sofa, Ruler } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { MobileBottomNavShell } from '@/components/ui/MobileBottomNavShell'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { Button } from '@/components/ui/primitives/Button'
import { ELEM_ICON } from '@/components/ui/vastu/tables'
import { analyzeHome, analyzeVastuZones, dashaVastuFocus, entranceVerdict, vastuBearing, ENTRANCE_DIRECTIONS, HOME_ZONES, ROOM_IDS, type EntranceDirection, type HomeRooms, type HomeZone, type RoomId } from '@/lib/engine/astroVastu'
import { HomeMapper } from '@/components/ui/vastu/HomeMapper'
import { DashaFocusCard } from '@/components/ui/vastu/DashaFocusCard'
import { AyadiCard } from '@/components/ui/vastu/AyadiCard'
import { LiveCompass } from '@/components/ui/vastu/LiveCompass'
import { VastuMuhurtaCard } from '@/components/ui/vastu/VastuMuhurtaCard'
import { TransitYearCard } from '@/components/ui/vastu/TransitYearCard'
import { FloorPlanOverlay } from '@/components/ui/vastu/FloorPlanOverlay'
import { HouseholdView } from '@/components/ui/vastu/HouseholdView'
import { useVastuText } from '@/components/ui/vastu/useVastuText'
import { ScoreBar, SectionTitle } from '@/components/ui/vastu/VastuPanelUi'
import { VastuBhavasTab } from '@/components/ui/vastu/tabs/VastuBhavasTab'
import { VastuMandalaTab } from '@/components/ui/vastu/tabs/VastuMandalaTab'
import { VastuDoshasTab } from '@/components/ui/vastu/tabs/VastuDoshasTab'
import { VastuRoomsTab } from '@/components/ui/vastu/tabs/VastuRoomsTab'
import { VastuRemediesTab } from '@/components/ui/vastu/tabs/VastuRemediesTab'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const ChakraSelector = dynamic(
  () => import('@/components/chakra/ChakraSelector').then(m => m.ChakraSelector),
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
      const res = await fetch('/api/vastu/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meta: chart.meta, home: { facing: facing ?? undefined, rooms, ayadi: ayadiInput } }),
      })
      if (!res.ok) { fail(); return }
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
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', color: 'var(--text-primary)', paddingBottom: isMobileNav ? '6rem' : undefined }}>

      {!showFull && (
        <div style={{
          padding: '0.75rem 1rem',
          background: 'var(--surface-3)',
          borderRadius: 'var(--r-md)',
          border: '1px solid var(--gold-faint)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: '0.55rem',
        }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            <Lock size={14} aria-hidden style={{ verticalAlign: '-2px', marginRight: 6 }} />
            {t('preview.body')}
          </div>
          <Link href="/pricing" style={{ textDecoration: 'none' }}>
            <Button variant="primary" size="sm">{t('preview.plans')}</Button>
          </Link>
        </div>
      )}

      {/* ── HERO HEADER ────────────────────────────────────────── */}
      <section className="vastu-hero-header">
        <div className="vastu-glow-top-right" /><div className="vastu-glow-bottom-left" />

        <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ flex: '1 1 280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
              <div className="vastu-icon-ring"></div>
              <div>
                <div style={{ fontSize: '0.6rem', letterSpacing: 0, textTransform: 'none', color: 'var(--text-gold)', fontWeight: 600, marginBottom: '0.15rem' }}>
                  {t('hero.kicker')}
                </div>
                <h1 style={{ margin: 0, fontSize: 'clamp(1.5rem, 4vw, 2.2rem)', fontWeight: 300, fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>
                  {t('hero.title')}
                </h1>
              </div>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '580px', margin: '0 0 1.5rem', lineHeight: 1.6 }}>
              {t.rich('hero.body', { em: (chunks) => <em>{chunks}</em> })}
            </p>
            <div style={{ display: 'flex', background: 'var(--surface-3)', padding: '3px', borderRadius: '10px', width: 'fit-content', border: '1px solid var(--border-soft)', gap: '2px' }}>
              {(['8', '16'] as const).map(m => (
                <button key={m} onClick={() => { setMode(m); setSelectedZone(null) }} style={{ padding: '0.42rem 1rem', borderRadius: '7px', border: 'none', background: mode === m ? 'var(--gold)' : 'transparent', color: mode === m ? 'var(--text-on-gold)' : 'var(--text-secondary)', cursor: 'pointer', transition: interactiveTransition('0.25s'), fontWeight: 600, fontSize: '0.78rem', boxShadow: mode === m ? '0 2px 10px rgba(201,168,76,0.35)' : 'none', fontFamily: 'inherit' }}>
                  {t('hero.kona', { count: m })}
                </button>
              ))}
            </div>
            {showFull && (
              <button type="button" onClick={exportReport} disabled={exporting}
                style={{ marginTop: '0.75rem', padding: '0.45rem 1rem', borderRadius: 8, border: '1px solid var(--border-bright)', background: 'var(--surface-2)', color: 'var(--text-gold)', fontWeight: 600, fontSize: '0.8rem', cursor: exporting ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
                {exporting ? t('export.working') : t('export.button')}
              </button>
            )}
          </div>

          <div className="vastu-grade-card" style={{ borderColor: gradeColor, boxShadow: `0 0 28px ${overallScore > 68 ? 'rgba(78,205,196,0.12)' : overallScore > 50 ? 'rgba(201,168,76,0.12)' : 'rgba(224,123,142,0.12)'}` }}>
            <div style={{ fontSize: '0.58rem', textTransform: 'none', letterSpacing: 0, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{t('hero.harmony')}</div>
            <div style={{ fontSize: '2.8rem', fontWeight: 600, color: gradeColor, lineHeight: 1 }}>{grade}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>{t('hero.score', { score: overallScore })}</div>
          </div>
        </div>

        {/* Quick Stats */}
        <div style={{ position: 'relative', marginTop: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.65rem' }}>
          {[
            { label: t('stats.power'),    value: dirName(bestZone.id),     sub: t('stats.strength', { score: bestZone.score }), color: 'var(--teal)' },
            { label: t('stats.weak'),     value: dirName(worstZone.id),    sub: t('stats.strength', { score: worstZone.score }), color: 'var(--rose)' },
            { label: t('stats.entrance'), value: dirName(bestEntrance.id), sub: bestEntrance.quality.split(',')[0], color: 'var(--gold)' },
            { label: t('stats.element'),  value: ELEM_ICON[dominantElement] + ' ' + el(dominantElement), sub: t('stats.dominant'), color: 'var(--accent)' },
          ].map(s => (
            <div key={s.label} className="vastu-stat-chip" style={{ borderLeftColor: s.color }}>
              <div style={{ fontSize: '0.58rem', textTransform: 'none', letterSpacing: 0, color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{s.label}</div>
              <div style={{ fontWeight: 600, color: s.color, fontSize: '0.95rem', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Main door — the entrance the user actually has */}
        <div className="vastu-entrance-card" style={{ position: 'relative', marginTop: '1rem', padding: '0.9rem 1rem', background: 'var(--surface-2)', borderRadius: '12px', border: '1px solid var(--border-soft)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{t('entrance.title')}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('entrance.subtitle')}</div>
            </div>
          </div>
          <div role="radiogroup" aria-label={t('entrance.title')} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {ENTRANCE_DIRECTIONS.map(dir => {
              const on = facing === dir
              return (
                <button
                  key={dir}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => chooseFacing(dir)}
                  style={{ minWidth: 44, minHeight: 32, padding: '0.3rem 0.7rem', borderRadius: '8px', border: `1px solid ${on ? 'var(--gold)' : 'var(--border-soft)'}`, background: on ? 'var(--gold)' : 'var(--surface-3)', color: on ? 'var(--text-on-gold)' : 'var(--text-secondary)', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'inherit', transition: interactiveTransition('0.2s') }}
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
              <div aria-live="polite" style={{ marginTop: '0.75rem', paddingLeft: '0.75rem', borderLeft: `3px solid ${vc}`, fontSize: '0.8rem', lineHeight: 1.5 }}>
                <div style={{ fontWeight: 600, color: vc }}>{t(`entrance.verdict.${entrance.band}`)} · {entrance.score}%</div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  {entrance.matchesLagna ? t('entrance.lagnaMatch', lagnaArgs) : t('entrance.lagnaOther', lagnaArgs)}
                </div>
                {entrance.band === 'weak' && showFull && entranceRemedy && (
                  <div style={{ color: 'var(--text-muted)', fontStyle: 'normal', marginTop: '0.2rem' }}>{t('entrance.remedy', { remedy: entranceRemedy })}</div>
                )}
              </div>
            )
          })()}
        </div>
      </section>

      {/* ── TAB NAVIGATION ─────────────────────────────────────── */}
      {!isMobileNav && (
        <nav style={{ display: 'flex', borderBottom: '1px solid var(--border)', overflowX: 'auto' }}>
          {visibleTabs.map(tab => (
            <button key={tab.id} onClick={() => selectTab(tab.id)} className={`vastu-tab-btn${activeTab === tab.id ? ' vastu-tab-active' : ''}`}>
              {tab.icon && <span style={{ fontSize: '1rem' }}>{tab.icon}</span>}
              <span>{tab.label}</span>
            </button>
          ))}
          {!showFull && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.65rem 1rem',
              fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap',
            }}>
              <Lock size={12} aria-hidden /> {t('preview.moreTabs')}
            </span>
          )}
        </nav>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: LAGNA CHART
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'chart' && (
        <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <SectionTitle icon="" title={t('chart.title')} subtitle={t('chart.subtitle')} />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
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
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
            gap: '0.6rem',
          }}>
            {chart.grahas
              .filter((g: { id: string }) => !['Ur', 'Ne', 'Pl'].includes(g.id))
              .map((g: { id: string; rashi: number; degree: number; dignity?: string; isRetro?: boolean }) => {
                const dignityColor =
                  g.dignity === 'exalted'      ? 'var(--teal)'  :
                  g.dignity === 'own'           ? 'var(--gold)'  :
                  g.dignity === 'moolatrikona'  ? 'var(--accent)':
                  g.dignity === 'debilitated'   ? 'var(--rose)'  : 'var(--text-secondary)'
                return (
                  <div key={g.id} style={{
                    padding: '0.5rem 0.75rem',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border-soft)',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.15rem',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.82rem', color: dignityColor, fontFamily: 'var(--font-chart-planets)' }}>
                        {g.id}{g.isRetro ? 'ᴿ' : ''}
                      </span>
                      {g.dignity && (
                        <span style={{ fontSize: '0.55rem', textTransform: 'none', letterSpacing: 0, color: dignityColor, opacity: 0.85 }}>
                          {t(`dignity.short.${g.dignity}`)}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {rname(g.rashi)}
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', opacity: 0.7 }}>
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
        <div className="fade-up" style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '2rem', alignItems: 'flex-start' }}>
          {/* SVG Compass */}
          <div style={{ flex: '0 0 auto', width: '100%', maxWidth: isMobile ? '100%' : '420px' }}>
            <div className="vastu-compass-container" style={{ position: 'relative', width: '100%', maxWidth: '420px', aspectRatio: '1', margin: '0 auto' }}>
              <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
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
                  const col = zone.score > 70 ? '#4ecdc4' : zone.score < 40 ? '#e07b8e' : '#c9a84c'
                  const active = selectedZone === zone.id
                  return (
                    <path key={zone.id} onClick={() => setSelectedZone(active ? null : zone.id)} className="zone-segment"
                      d={`M 100 100 L ${x1} ${y1} A 89 89 0 0 1 ${x2} ${y2} Z`}
                      fill={col} stroke={active ? col : 'var(--border)'} strokeWidth={active ? 1.2 : 0.4}
                      style={{ cursor: 'pointer', transition: interactiveTransition('0.3s'), opacity: active ? 0.58 : zone.score > 70 ? 0.2 : zone.score < 40 ? 0.14 : 0.11, filter: active ? 'url(#segGlow)' : 'none' }}
                    />
                  )
                })}

                {/* Labels */}
                {analysis.map(zone => {
                  const angle = zone.angle * Math.PI/180
                  const tx = 100+70*Math.cos(angle), ty = 100+70*Math.sin(angle)
                  const active = selectedZone === zone.id
                  const col = zone.score > 70 ? '#4ecdc4' : zone.score < 40 ? '#e07b8e' : '#c9a84c'
                  return <text key={'lbl-'+zone.id} x={tx} y={ty} textAnchor="middle" fill={active ? col : 'var(--text-muted)'} fontSize={mode==='16'?3.8:5.5} fontWeight={active?800:500} transform={`rotate(90 ${tx} ${ty})`} style={{ transition: interactiveTransition('0.3s'), pointerEvents: 'none' }}>{zone.id}</text>
                })}

                {/* Score dots */}
                {analysis.map(zone => {
                  const angle = zone.angle * Math.PI/180
                  const tx = 100+93*Math.cos(angle), ty = 100+93*Math.sin(angle)
                  const col = zone.score > 70 ? '#4ecdc4' : zone.score < 40 ? '#e07b8e' : '#c9a84c'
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
                  style={{ position: 'absolute', top: '50%', left: '50%', transform: `rotate(${p.angle}deg) translateX(${isMobile?p.r*0.78:p.r}px)`, background: p.isRetro ? 'rgba(224,123,142,0.18)' : 'var(--surface-4)', backdropFilter: 'blur(4px)', borderRadius: '50%', width: isMobile?'22px':'28px', height: isMobile?'22px':'28px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isMobile?'0.55rem':'0.65rem', fontWeight: 600, border: `2px solid ${p.isRetro?'var(--rose)':'var(--gold)'}`, boxShadow: `0 2px 10px rgba(0,0,0,0.5), 0 0 8px ${p.isRetro?'rgba(224,123,142,0.4)':'rgba(201,168,76,0.3)'}`, zIndex: 10, cursor: 'help', transition: interactiveTransition('0.5s cubic-bezier(0.22,1,0.36,1)') }}>
                  <span style={{ transform: `rotate(${-p.angle}deg)`, color: p.isRetro?'var(--rose)':'var(--text-gold)' }}>{p.id}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Panel */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {selectedZone ? (() => {
              const z = analysis.find(z => z.id === selectedZone)!
              const sc = z.score > 70 ? 'var(--teal)' : z.score < 40 ? 'var(--rose)' : 'var(--gold)'
              const ng = tables.navagraha.find(n => n.dir === z.id || n.dir === z.id)
              return (
                <div className="card" style={{ padding: '1.75rem', border: `1px solid ${sc}`, boxShadow: `0 8px 40px rgba(0,0,0,0.3), 0 0 25px ${sc}18` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <div style={{ fontSize: '0.6rem', textTransform: 'none', letterSpacing: 0, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{t('compass.zoneAnalysis')}</div>
                      <h2 style={{ margin: 0, color: sc, fontSize: '1.6rem', fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>{z.name}</h2>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '0.2rem' }}>
                        {t('compass.elementLine', { icon: ELEM_ICON[z.element] ?? '', element: el(z.element), prana: t(`prana.${z.prana}`) })}
                      </div>
                    </div>
                    <button onClick={() => setSelectedZone(null)} style={{ background: 'var(--surface-3)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.35rem 0.7rem', fontSize: '0.8rem', fontFamily: 'inherit' }}>✕</button>
                  </div>

                  <div style={{ marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{t('compass.energy')}</span>
                      <span style={{ color: sc, fontWeight: 600 }}>{z.score}% — {z.score > 70 ? t('score.high') : z.score < 40 ? t('score.low') : t('score.mid')}</span>
                    </div>
                    <ScoreBar score={z.score} height={10} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                    {[
                      { l: t('compass.quality'),    v: z.quality },
                      { l: t('compass.prana'),     v: t('compass.pranaValue', { prana: t(`prana.${z.prana}`) }) },
                      { l: t('compass.element'),    v: `${ELEM_ICON[z.element] ?? ''} ${el(z.element)}` },
                      { l: t('compass.deityLord'), v: gname(z.ruling) },
                    ].map(item => (
                      <div key={item.l} style={{ padding: '0.7rem', background: 'var(--surface-3)', borderRadius: '10px' }}>
                        <div style={{ fontSize: '0.6rem', textTransform: 'none', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>{item.l}</div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{item.v}</div>
                      </div>
                    ))}
                  </div>

                  {ng && (
                    <div style={{ marginBottom: '1rem', padding: '0.85rem', background: 'var(--surface-2)', borderRadius: '10px', border: '1px solid var(--border-soft)', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                      <span style={{ fontSize: '1.4rem' }}></span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.2rem' }}>{t('compass.navagrahaLord', { name: ng.name })}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{ng.qual}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-gold)', marginTop: '0.3rem', fontStyle: 'normal' }}>{t('compass.mantra', { mantra: ng.mantra })}</div>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '0.6rem', textTransform: 'none', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>{t('compass.occupants')}</div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {z.occupants.length > 0 ? z.occupants.map(o => <span key={o.id} className="badge badge-accent">{o.id}{o.isRetro?' ℞':''}</span>) : <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>{t('compass.none')}</span>}
                      </div>
                    </div>
                    <div style={{ padding: '0.9rem', borderRadius: '10px', borderLeft: `4px solid ${z.score < 50 ? 'var(--rose)' : 'var(--teal)'}`, background: z.score < 50 ? 'rgba(224,123,142,0.05)' : 'rgba(78,205,196,0.05)', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                      <strong style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.68rem', textTransform: 'none', color: z.score < 50 ? 'var(--rose)' : 'var(--teal)' }}>{z.score < 50 ? t('compass.remedyTitle') : t('compass.leverageTitle')}</strong>
                      {z.score < 50
                        ? t('compass.remedyBody', { element: el(z.element), name: z.name, graha: gname(z.ruling), icon: ELEM_ICON[z.element] ?? '' })
                        : t('compass.leverageBody', { quality: z.quality.toLowerCase(), icon: ELEM_ICON[z.element] ?? '', element: el(z.element) })}
                    </div>
                  </div>
                </div>
              )
            })() : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2,1fr)', gap: '0.45rem', maxHeight: isMobile ? 'none' : '440px', overflowY: 'auto' }}>
                  {analysis.map(zone => {
                    const sc = zone.score > 70 ? 'var(--teal)' : zone.score < 40 ? 'var(--rose)' : 'var(--gold)'
                    return (
                      <button key={zone.id} onClick={() => setSelectedZone(zone.id)} className="vastu-zone-card" style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '0.6rem 0.85rem', background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: '10px', cursor: 'pointer', textAlign: 'left', width: '100%', transition: interactiveTransition('0.2s'), fontFamily: 'inherit' }}>
                        <div style={{ width: 9, height: 9, borderRadius: '50%', background: sc, flexShrink: 0, boxShadow: `0 0 6px ${sc}` }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.83rem', display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '0.4rem' }}>{dirName(zone.id)}</span>
                            <span style={{ color: sc, flexShrink: 0 }}>{zone.score}%</span>
                          </div>
                          <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '0.1rem' }}>{zone.quality.split(',')[0]}</div>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textAlign: 'center', fontStyle: 'normal', margin: 0 }}>{t('compass.clickHint')}</p>
              </>
            )}

            {/* Axis Conflict (Veedhi Shoola) */}
            <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--rose)' }}>
              <h4 style={{ margin: '0 0 0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--rose)', fontSize: '0.9rem' }}>{t('compass.axisTitle')}</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {[['N','S'],['E','W'],['NE','SW'],['SE','NW']].map(([a, b]) => {
                  const za = analysis.find(z => z.id === a), zb = analysis.find(z => z.id === b)
                  if (!za || !zb) return null
                  const conflict = (za.score > 70 && zb.score < 30) || (za.score < 30 && zb.score > 70)
                  return (
                    <div key={a+b} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', background: conflict ? 'rgba(224,123,142,0.07)' : 'var(--surface-2)', borderRadius: '8px', border: '1px solid var(--border-soft)' }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>{dirName(a)} ⟷ {dirName(b)}</span>
                      <span style={{ fontSize: '0.72rem', color: conflict ? 'var(--rose)' : 'var(--teal)', fontWeight: 600 }}>{conflict ? t('compass.tension') : t('compass.balanced')}</span>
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
        <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {dashaFocus && <DashaFocusCard focus={dashaFocus} showFull={showFull} dirName={dirName} gname={gname} />}
          <TransitYearCard ascRashi={ascRashi} zoneScores8={zoneScores8} showFull={showFull} dirName={dirName} gname={gname} rname={rname} />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: MY HOME — floor plan, room mapper, household
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'home' && (
        <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          <FloorPlanOverlay zones={analysis} sectorAngle={sectorAngle} dirName={dirName} onMarkRoom={addRoom} roomsAt={roomsAt} />
          <HomeMapper rooms={rooms} findings={homeFindings} onToggle={toggleRoom} onClear={() => saveRooms({})} dirName={dirName} />
          <HouseholdView chart={chart} ownerZones={zoneScores8} platinum={planMeetsUiGate(userPlan, 'platinum')} dirName={dirName} />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          TAB: PLOT & BUILD — Ayadi size and building muhurta
          ══════════════════════════════════════════════════════════ */}
      {activeTab === 'build' && (
        <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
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
          <section className="card-gold" style={{ padding: isMobile ? '1.5rem' : '2.5rem', borderRadius: 'var(--r-lg, 16px)', marginTop: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', marginBottom: '2rem', flexDirection: isMobile ? 'column' : 'row', gap: '1rem' }}>
              <div>
                <h2 style={{ margin: '0 0 0.25rem', fontFamily: 'var(--font-display)', fontSize: isMobile ? '1.4rem' : '1.9rem', fontWeight: 300 }}>{t('report.title')}</h2>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('report.sources')}</div>
              </div>
              <div className="badge badge-gold" style={{ padding: isMobile ? '6px 14px' : '10px 22px', fontSize: isMobile ? '0.88rem' : '1rem' }}>{t('report.grade', { grade })}</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: isMobile ? '1.5rem' : '2.5rem' }}>
              {([
                { key: 'strength', color: 'var(--teal)' },
                { key: 'weakness', color: 'var(--rose)' },
                { key: 'recommendation', color: 'var(--text-gold)' },
              ] as const).map((item, idx) => (
                <div key={item.key} style={{ borderRight: isMobile || idx === 2 ? 'none' : '1px solid rgba(201,168,76,0.2)', paddingRight: isMobile || idx === 2 ? 0 : '2.5rem', borderBottom: isMobile && idx < 2 ? '1px solid rgba(201,168,76,0.1)' : 'none', paddingBottom: isMobile && idx < 2 ? '1.5rem' : 0 }}>
                  <h4 style={{ textTransform: 'none', fontSize: '0.65rem', letterSpacing: 0, marginBottom: '0.75rem', color: item.color }}>{t(`report.${item.key}`)}</h4>
                  <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 300, lineHeight: 1.65 }}>
                    {item.key === 'strength' && t.rich('report.strengthBody', { zone: bestZone.name, score: bestZone.score, quality: bestZone.quality.split(',')[0].toLowerCase(), b: (chunks) => <b>{chunks}</b> })}
                    {item.key === 'weakness' && t.rich('report.weaknessBody', { zone: worstZone.name, score: worstZone.score, quality: worstZone.quality.split(',')[0].toLowerCase(), b: (chunks) => <b>{chunks}</b> })}
                    {item.key === 'recommendation' && t.rich('report.recommendationBody', { entrance: bestEntrance.name, icon: ELEM_ICON[dominantElement] ?? '', element: el(dominantElement), graha: gname(worstZone.ruling), b: (chunks) => <b>{chunks}</b> })}
                  </p>
                </div>
              ))}
            </div>

            <div className="divider" style={{ margin: '2rem 0', opacity: 0.2 }} />
            <p style={{ textAlign: 'center', fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
              {t('report.footer')}<br/>
              {t('report.footer2')}
            </p>
          </section>

          <div style={{ padding: '0.85rem 1.2rem', background: 'rgba(201,168,76,0.04)', borderRadius: 'var(--r-md)', border: '1px dashed var(--border-bright)', fontSize: '0.76rem', color: 'var(--text-muted)', fontStyle: 'normal', lineHeight: 1.55 }}>
            {t('report.disclaimer')}
          </div>
        </>
      ) : (
        <div style={{
          padding: '1rem 1.15rem',
          background: 'var(--surface-2)',
          borderRadius: 'var(--r-md)',
          border: '1px solid var(--border-soft)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            {t.rich('preview.unlock', { grade, b: (chunks) => <strong style={{ color: 'var(--text-gold)' }}>{chunks}</strong> })}
          </div>
          <Link href="/pricing" style={{ textDecoration: 'none' }}>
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
