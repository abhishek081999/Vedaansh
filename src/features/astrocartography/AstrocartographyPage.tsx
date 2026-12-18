'use client'
// @refresh reset — remount the Leaflet map on Fast Refresh instead of reattaching it.

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import React, { useState, useCallback, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { useSession } from 'next-auth/react'
import { useChart } from '@/components/providers/ChartProvider'
import type { GrahaId, UserPlan } from '@/types/astrology'
import { buildAcgChartProfile } from '@/lib/engine/acgChartProfile'
import type { ACGDataBundle, ACGLineData, ACGNatalInfo, ACGParan, ACGStarParan, ComparePoint } from '@/features/astrocartography/acgTypes'
import type { PartnerState } from '@/features/astrocartography/AcgCouplePanel'
import { COMPARE_MAX } from '@/features/astrocartography/AcgComparePanel'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { Globe, Map, Sparkles, BookOpen, Scale, HeartHandshake } from 'lucide-react'
import type { ACGAnalysisTab } from '@/features/astrocartography/AstroCartographyAnalysis'
import { MobileBottomNavShell } from '@/components/ui/MobileBottomNavShell'

const AstroCartographyMap = dynamic(() => import('@/features/astrocartography/AstroCartographyMap'), { ssr: false, loading: () => <PanelLoader minHeight={420} /> })
const AstroCartographyAnalysis = dynamic(() => import('@/features/astrocartography/AstroCartographyAnalysis').then(m => m.AstroCartographyAnalysis), { ssr: false, loading: () => <PanelLoader /> })

type MobileView = 'map' | ACGAnalysisTab

export default function ACGPage() {
  const t = useTranslations('acg.page')
  const tStats = useTranslations('acg.stats')
  const tMobile = useTranslations('acg.mobileTabs')
  const { chart } = useChart()
  const { data: session } = useSession()
  const userPlan = (session?.user?.plan ?? 'free')
  const [selectedPlanets, setSelectedPlanets] = useState<Set<GrahaId>>(new Set(['Su', 'Mo', 'Ju', 'Ve']))
  const [activeParans, setActiveParans] = useState<ACGParan[]>([])
  const [starParans, setStarParans] = useState<ACGStarParan[]>([])
  const [natalData, setNatalData] = useState<ACGLineData[]>([])
  const [comparePoints, setComparePoints] = useState<ComparePoint[]>([])
  const [focusPoint, setFocusPoint] = useState<ComparePoint | null>(null)
  const [partner, setPartner] = useState<PartnerState | null>(null)

  const profile = useMemo(() => (chart ? buildAcgChartProfile(chart) : null), [chart])
  const natalInfo = useMemo<ACGNatalInfo | null>(() => chart ? {
    name: chart.meta.name,
    birthDate: chart.meta.birthDate,
    ayanamsha: chart.meta.ayanamshaValue,
    ascRashi: chart.lagnas.ascRashi,
    sunSidereal: chart.grahas.find(g => g.id === 'Su')?.totalDegree,
    settings: chart.meta.settings,
    gender: chart.meta.gender,
    grahas: chart.grahas.filter(g => ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'].includes(g.id)).map(g => ({ id: g.id, totalDegree: g.totalDegree })),
  } : null, [chart])

  const addCompare = useCallback((p: ComparePoint) => {
    setComparePoints(prev => prev.some(x => x.id === p.id) || prev.length >= COMPARE_MAX ? prev : [...prev, p])
  }, [])
  const removeCompare = useCallback((id: string) => setComparePoints(prev => prev.filter(p => p.id !== id)), [])
  const [isMobile, setIsMobile] = useState(false)
  const [mobileView, setMobileView] = useState<MobileView>('map')

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    if (!isMobile) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [mobileView, isMobile])

  const handleDataChange = useCallback((d: ACGDataBundle) => {
    setSelectedPlanets(d.visible)
    setActiveParans(d.parans)
    setStarParans(d.starParans)
    setNatalData(d.natal)
  }, [])
  const focusPlace = useCallback((p: ComparePoint) => {
    setFocusPoint({ ...p })
    setMobileView('map')
  }, [])

  const mobileTabs = [
    { id: 'map' as const, icon: Map, label: tMobile('map') },
    { id: 'cities' as const, icon: Globe, label: tMobile('cities') },
    { id: 'parans' as const, icon: Sparkles, label: tMobile('cross') },
    { id: 'compare' as const, icon: Scale, label: tMobile('compare') },
    { id: 'couple' as const, icon: HeartHandshake, label: tMobile('couple') },
    { id: 'guide' as const, icon: BookOpen, label: tMobile('guide') },
  ]

  const analysisTab: ACGAnalysisTab =
    mobileView !== 'map'
      ? mobileView
      : 'cities'

  if (!chart || !natalInfo) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', padding: isMobile ? '2rem 1rem' : '4rem 2rem', minHeight: '80vh' }}>
        <div className="card glass-glow" style={{ maxWidth: '500px', width: '100%', textAlign: 'center', padding: isMobile ? '2rem' : '3.5rem', position: 'relative', overflow: 'hidden' }}>
          <div style={{ 
            position: 'absolute', top: '-10%', left: '-10%', width: '120%', height: '120%', 
            background: 'radial-gradient(circle at center, var(--gold-faint) 0%, transparent 70%)',
            zIndex: -1, opacity: 0.5
          }} />
          <div style={{ fontSize: isMobile ? '3.5rem' : '4.5rem', marginBottom: '1.5rem', filter: 'drop-shadow(0 0 20px var(--gold-glow))' }}></div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: isMobile ? 'var(--text-3xl)' : '2.2rem', color: 'var(--text-gold)', marginBottom: '1rem', fontWeight: 600 }}>{t('emptyTitle')}</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem', lineHeight: 1.6, fontSize: 'var(--text-base)' }}>
            {t('emptyBody')}
          </p>
          <Link href="/?new=true" className="btn btn-primary" style={{ padding: '0.85rem 2.5rem', textDecoration: 'none', fontSize: 'var(--text-base)' }}>
            {t('emptyCta')}
          </Link>
        </div>
      </div>
    )
  }

  const showMap = !isMobile || mobileView === 'map'
  const showAnalysis = !isMobile || mobileView !== 'map'

  const pagePad = isMobile ? '1rem' : '2.5rem'
  const pagePadBottom = isMobile ? '6rem' : pagePad

  return (
    <div className="fade-up" style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: isMobile ? '1rem' : '2rem', 
      paddingTop: pagePad,
      paddingLeft: pagePad,
      paddingRight: pagePad,
      paddingBottom: pagePadBottom,
      position: 'relative'
    }}>
      {/* Background Decor */}
      <div style={{ 
        position: 'absolute', top: 0, right: 0, width: '40%', height: '400px', 
        background: 'radial-gradient(ellipse at top right, var(--gold-faint) 0%, transparent 70%)',
        zIndex: -1, pointerEvents: 'none', opacity: 0.6
      }} />

      <header style={{ marginBottom: isMobile ? '0.5rem' : '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <span className="badge-accent" style={{ padding: '0.25rem 0.75rem', fontSize: 'var(--text-3xs)' }}>{t('badge')}</span>
          <div style={{ height: '1px', flex: 1, background: 'linear-gradient(90deg, var(--border-bright), transparent)' }} />
          <span className="label-caps" style={{ color: 'var(--gold)', letterSpacing: 0 }}>{t('precision')}</span>
        </div>
        
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem' }}>
          <div>
            <h1 style={{ 
              fontFamily: 'var(--font-display)', 
              fontSize: isMobile ? '2rem' : '3.2rem', 
              fontWeight: 500,
              margin: 0,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
            }}>
              {t('heading')}
            </h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.75rem', maxWidth: '700px', fontSize: isMobile ? 'var(--text-base)' : 'var(--text-lg)', lineHeight: 1.5 }}>
              {t('subtitle')}
            </p>
          </div>
          
          {!isMobile && (
            <div style={{ display: 'flex', gap: '1.5rem', padding: '1rem 1.25rem', borderLeft: '2px solid var(--gold-faint)', background: 'var(--surface-1)', borderRadius: '12px' }}>
                <StatItem label={tStats('activeLayers')} value={selectedPlanets.size} />
                <StatItem label={tStats('planetLines')} value={selectedPlanets.size * 4} />
                <StatItem label={tStats('crossings')} value={activeParans.length} />
            </div>
          )}
        </div>
      </header>

      <main style={{ 
        display: 'grid', 
        gridTemplateColumns: isMobile ? '1fr' : '1fr 380px', 
        gap: isMobile ? '1.5rem' : '2.5rem', 
        alignItems: 'start' 
      }}>
        {showMap && (
          <div className="card glass" style={{ 
            padding: '0.35rem', 
            overflow: 'hidden', 
            height: isMobile ? 'calc(100dvh - 220px)' : '820px',
            minHeight: isMobile ? '480px' : undefined,
            border: '1px solid var(--border-bright)',
            boxShadow: 'var(--shadow-lift)',
            position: 'relative'
          }}>
            <AstroCartographyMap 
              jd={chart.meta.julianDay} 
              birthCoords={[chart.meta.latitude, chart.meta.longitude]} 
              natal={natalInfo}
              profile={profile}
              userPlan={userPlan}
              partner={partner}
              focusPoint={focusPoint}
              onDataChange={handleDataChange}
              onAddCompare={addCompare}
            />
          </div>
        )}
        {showAnalysis && (
          <aside 
            className="acg-side-scroll"
            style={{ 
              position: isMobile ? 'static' : 'sticky', 
              top: '2.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.5rem',
              maxHeight: isMobile ? 'none' : 'calc(100vh - 5rem)',
              overflowY: isMobile ? 'visible' : 'auto',
              paddingRight: isMobile ? 0 : '0.5rem'
            }}
          >
            <style dangerouslySetInnerHTML={{ __html: `
              .acg-side-scroll::-webkit-scrollbar { width: 4px; }
              .acg-side-scroll::-webkit-scrollbar-track { background: transparent; }
              .acg-side-scroll::-webkit-scrollbar-thumb { background: var(--gold-faint); border-radius: 10px; }
            ` }} />
            <AstroCartographyAnalysis 
              visiblePlanets={selectedPlanets} 
              parans={activeParans}
              starParans={starParans}
              natalData={natalData}
              profile={profile}
              userPlan={userPlan}
              comparePoints={comparePoints}
              onAddCompare={addCompare}
              onRemoveCompare={removeCompare}
              onFocusPlace={focusPlace}
              partner={partner}
              onPartner={setPartner}
              activeTab={isMobile ? analysisTab : undefined}
              onTabChange={isMobile ? (tab) => setMobileView(tab) : undefined}
              hideTabBar={isMobile}
            />
            
            <div className="card-gold" style={{ padding: '1.1rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: 'var(--text-xl)', flexShrink: 0 }}></span>
              <div>
                <p style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 600, fontSize: 'var(--text-sm)' }}>{t('tipTitle')}</p>
                <p style={{ margin: '0.3rem 0 0', color: 'var(--text-secondary)', fontSize: 'var(--text-xs)', lineHeight: 1.45 }}>
                  {t('tipBody')}
                </p>
              </div>
            </div>
          </aside>
        )}
      </main>

      {isMobile && (
        <MobileBottomNavShell
          ariaLabel={t('navAria')}
          tabs={mobileTabs.map(({ id, icon, label }) => ({
            id,
            icon,
            label,
            active: mobileView === id,
            onClick: () => setMobileView(id),
          }))}
        />
      )}
    </div>
  )
}

function StatItem({ label, value }: { label: string, value: number | string }) {
    return (
        <div style={{ textAlign: 'right' }}>
            <div className="label-caps" style={{ fontSize: 'var(--text-3xs)', marginBottom: '0.2rem' }}>{label}</div>
            <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, color: 'var(--gold)', fontFamily: 'var(--font-display)' }}>{value}</div>
        </div>
    )
}
