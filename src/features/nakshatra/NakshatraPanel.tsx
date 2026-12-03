'use client'// ─────────────────────────────────────────────────────────────
//  src/features/nakshatra/NakshatraPanel.tsx
//  Nakshatra workspace: birth star, D1 chart, and analysis tabs
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'
import { Moon } from 'lucide-react'
import { MobileBottomNavShell } from '@/components/ui/MobileBottomNavShell'
import { NakshatraProfessionTab } from '@/features/nakshatra/NakshatraProfessionTab'
import { NakshatraMedicalTab } from '@/features/nakshatra/NakshatraMedicalTab'
import { NakshatraTaramandalTab } from '@/features/nakshatra/NakshatraTaramandalTab'
import { NakshatraNavtaraTab } from '@/features/nakshatra/NakshatraNavtaraTab'
import { NakshatraSystemTab, type NakshatraSystemSection } from '@/features/nakshatra/NakshatraAdvancedTab'
import { NakshatraExtrasTab, type NakshatraExtrasSection } from '@/features/nakshatra/NakshatraExtrasTab'
import { NakshatraJourneyTab } from '@/features/nakshatra/NakshatraJourneyTab'
import { getNakshatraCharacteristics, checkPanchaka, getGraNakPositions } from '@/lib/engine/nakshatraAdvanced'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import { GRAHA_NAMES } from '@/types/astrology'
import type { ChartOutput, Rashi, UserPlan } from '@/types/astrology'
import { NakshatraWheel } from '@/features/nakshatra/NakshatraWheel'
import { Button } from '@/components/ui/primitives/Button'
import { cn } from '@/lib/ui/cn'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { useLang } from '@/i18n/useLang'
import { termHi } from '@/i18n/jyotish'
import styles from './NakshatraPanel.module.css'
import { NAKSHATRA_TAB_GROUPS, groupOf, SYSTEM_TABS, EXTRA_TABS, ganaClass } from './nakshatraShared'
import type { SubTab, GroupId, Placement } from './nakshatraShared'
import { OverviewTab } from './NakshatraOverviewTab'
import { BestDaysTab, MuhurtaTab, PanchakaTab } from './NakshatraTimingTabs'
import { PlanetTab, CompatTab, RemediesTab } from './NakshatraChartTabs'

export { NAKSHATRA_TAB_GROUPS } from './nakshatraShared'
export type { NakshatraSubTab } from './nakshatraShared'


export function NakshatraEmpty({
  onOpenBirthForm,
  detailKey = 'emptyDetail',
}: {
  onOpenBirthForm: () => void
  detailKey?: 'emptyDetail' | 'emptyTabDetail'
}) {
  const t = useTranslations('nakshatra.page')
  return (
    <div className={styles.emptyWrap}>
      <div className={styles.emptyIcon} aria-hidden>
        <Moon size={26} />
      </div>
      <h2 className={styles.emptyTitle}>{t('emptyTitle')}</h2>
      <p className={styles.emptyText}>{t(detailKey)}</p>
      <Button onClick={onOpenBirthForm}>{t('openBirthForm')}</Button>
    </div>
  )
}

export function NakshatraPanel({ chart, initialTab = 'overview' }: { chart: ChartOutput; initialTab?: SubTab }) {
  const tHero = useTranslations('nakshatra.hero')
  const tChart = useTranslations('nakshatra.chart')
  const tTabs = useTranslations('nakshatra.tabs')
  const tGroups = useTranslations('nakshatra.groups')
  const tPlanet = useTranslations('nakshatra.planet')
  const { hi, lang } = useLang()
  const nm = (en: string) => (hi ? termHi(en) : en)
  const [subTab, setSubTab] = useState<SubTab>(initialTab)
  const { data: session } = useSession()
  const userPlan = (session?.user?.plan ?? 'free')
  const [chartView, setChartView] = useState<'stars' | 'rashi'>('stars')
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    if (initialTab) setSubTab(initialTab)
  }, [initialTab])

  // Remember the last tab opened in each group so switching groups returns to it.
  const [lastInGroup, setLastInGroup] = useState<Partial<Record<GroupId, SubTab>>>({})
  const activeGroup = groupOf(subTab)
  const openTab = (tab: SubTab) => {
    setSubTab(tab)
    setLastInGroup(prev => ({ ...prev, [groupOf(tab)]: tab }))
    // Keep the address bar (and so the sidenav / header highlight) on the open tab.
    const path = `${hi ? '/hi' : ''}/nakshatra/${tab}`
    if (window.location.pathname !== path) window.history.replaceState(window.history.state, '', path)
  }
  const openGroup = (id: GroupId) => {
    const group = NAKSHATRA_TAB_GROUPS.find(g => g.id === id)!
    openTab(lastInGroup[id] ?? group.tabs[0].id)
  }
  const groupTabs = NAKSHATRA_TAB_GROUPS.find(g => g.id === activeGroup)!.tabs

  // Long groups scroll sideways; keep the selected tab in view.
  const tabRowRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = tabRowRef.current
    const active = row?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!row || !active) return
    const left = active.offsetLeft - row.clientWidth / 2 + active.offsetWidth / 2
    row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [subTab])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [subTab])

  const moon = chart.grahas.find(g => g.id === 'Mo')
  const birthNakIdx = moon?.nakshatraIndex ?? 0
  const birthNakPada = moon?.pada ?? 1

  const chars = useMemo(() => getNakshatraCharacteristics(birthNakIdx, birthNakPada, lang), [birthNakIdx, birthNakPada, lang])
  const starName = nm(chars.name)
  const lordName = nm(GRAHA_NAMES[chars.lord])

  const planetPos = useMemo(() => {
    const base = getGraNakPositions(chart.grahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id)), lang)
    const ascDeg = chart.lagnas.ascDegree
    const lagNakIdx = Math.floor(ascDeg / (360 / 27))
    const lagNakPada = Math.floor(((ascDeg % (360 / 27)) / (360 / 27)) * 4) + 1
    const lagChars = getNakshatraCharacteristics(lagNakIdx, lagNakPada, lang)
    const lagPosition: Placement = {
      grahaId: 'As',
      grahaName: tPlanet('lagna'),
      nakshatraIndex: lagNakIdx,
      nakshatraName: lagChars.name,
      pada: lagNakPada,
      lord: lagChars.lord,
      gana: lagChars.gana,
      degree: ascDeg,
      panchaka: checkPanchaka(lagNakIdx, lang).panchaka,
    }
    return [lagPosition, ...base]
  }, [chart.grahas, chart.lagnas, tPlanet, lang])

  const d1Grahas = chart.vargas?.D1 ?? chart.grahas
  const ascRashi = chart.lagnas.ascRashi as Rashi
  const moonNakIdx = moon?.nakshatraIndex ?? 0
  const tithiNum = chart.panchang.tithi.number
  const varaNum = chart.panchang.vara.number

  return (
    <div className={cn(styles.workspace, isMobile && styles.workspaceMobile)}>
      <header className={styles.hero}>
        <div className={styles.heroGlow} aria-hidden />
        <div className={styles.heroTop}>
          <div className={styles.moonMark} aria-hidden>
            <Moon size={20} />
          </div>
          <div className={styles.heroCopy}>
            <div className={styles.titleRow}>
              <h2 className={styles.heroTitle}>{starName}</h2>
              <span className={styles.padaBadge}>{tHero('pada', { n: chars.pada })}</span>
            </div>
            <p className={styles.heroSub}>
              {tHero('moonSub', { lord: lordName })}
            </p>
          </div>
        </div>
        <div className={styles.statGrid}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{tHero('lord')}</div>
            <div className={styles.statValue}>{lordName}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{tHero('gana')}</div>
            <div className={cn(styles.statValue, ganaClass(chars.gana))}>{nm(chars.gana)}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{tHero('deity')}</div>
            <div className={styles.statValue}>{chars.deity}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>{tHero('yoni')}</div>
            <div className={styles.statValue}>{chars.yoni}</div>
          </div>
        </div>
        <div className={styles.shakti}>
          <span className={styles.shaktiLabel}>{tHero('shakti')}</span>
          <p className={styles.shaktiQuote}>{chars.shakti}</p>
        </div>
      </header>

      <div className={styles.layout}>
        <aside className={styles.chartCol}>
          <div className={styles.chartCard}>
            <div className={styles.chartLabel}>
              <span className={styles.chartTitle}>{chartView === 'stars' ? tChart('starsTitle') : tChart('rashiTitle')}</span>
              <div className={styles.viewToggle} role="tablist" aria-label={tChart('typeAria')}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartView === 'stars'}
                  className={cn(styles.viewBtn, chartView === 'stars' && styles.viewBtnOn)}
                  onClick={() => setChartView('stars')}
                >
                  {tChart('nakshatras')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartView === 'rashi'}
                  className={cn(styles.viewBtn, chartView === 'rashi' && styles.viewBtnOn)}
                  onClick={() => setChartView('rashi')}
                >
                  {tChart('rashi')}
                </button>
              </div>
            </div>
            {chartView === 'stars' ? (
              <NakshatraWheel
                key={birthNakIdx}
                birthIndex={birthNakIdx}
                birthPada={birthNakPada}
                lang={lang}
                markers={planetPos.map(p => ({
                  id: p.grahaId,
                  nakshatraIndex: p.nakshatraIndex,
                  pada: p.pada,
                }))}
              />
            ) : (
            <div className={styles.chartBody}>
              <ChakraSelector
                ascRashi={ascRashi}
                grahas={d1Grahas}
                moonNakIndex={moonNakIdx}
                arudhas={chart.arudhas}
                tithiNumber={tithiNum}
                varaNumber={varaNum}
                showCharaDrishtiControls
                defaultStyle="north"
                size={340}
              />
            </div>
            )}
            {chartView === 'rashi' && (
            <p className={styles.moonNote}>
              <span>
                {tChart.rich('moonNote', {
                  name: starName,
                  pada: chars.pada,
                  strong: (c) => <strong>{c}</strong>,
                })}
              </span>
              <span className={styles.moonLord}>{tChart('moonLord', { lord: lordName })}</span>
            </p>
            )}
          </div>
        </aside>

        <div className={styles.mainCol}>
          <div className={cn(styles.panel, styles.panelFlow)}>
            <div className={styles.tabScrollSticky}>
              {!isMobile && (
                <div className={styles.groupBar} role="tablist" aria-label={tGroups('aria')}>
                  {NAKSHATRA_TAB_GROUPS.map(g => (
                    <button
                      key={g.id}
                      type="button"
                      role="tab"
                      aria-selected={activeGroup === g.id}
                      onClick={() => openGroup(g.id)}
                      className={cn(styles.groupBtn, activeGroup === g.id && styles.groupBtnOn)}
                    >
                      <g.Icon size={15} aria-hidden />
                      {tGroups(g.id)}
                    </button>
                  ))}
                </div>
              )}
              <div ref={tabRowRef} className={styles.tabRow} role="tablist" aria-label={tTabs('analysisAria')}>
                {groupTabs.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={subTab === tab.id}
                    onClick={() => openTab(tab.id)}
                    className={cn(styles.tabBtn, subTab === tab.id && styles.tabBtnActive)}
                  >
                    <tab.Icon size={14} aria-hidden />
                    {tTabs(tab.id)}
                  </button>
                ))}
              </div>
            </div>

            {subTab === 'overview' ? (
              <OverviewTab chars={chars} placements={planetPos} />
            ) : (
              <TabContent
                subTab={subTab}
                birthNakIdx={birthNakIdx}
                birthNakPada={birthNakPada}
                chart={chart}
                planetPos={planetPos}
                userPlan={userPlan}
              />
            )}
          </div>
        </div>
      </div>

      {isMobile && (
        <MobileBottomNavShell
          ariaLabel={tTabs('sectionsAria')}
          compact
          tabs={NAKSHATRA_TAB_GROUPS.map(g => ({
            id: g.id,
            icon: g.Icon,
            label: tGroups(g.id),
            active: activeGroup === g.id,
            onClick: () => openGroup(g.id),
          }))}
        />
      )}
    </div>
  )
}

function TabContent({
  subTab,
  birthNakIdx,
  birthNakPada,
  chart,
  planetPos,
  userPlan,
}: {
  subTab: SubTab
  birthNakIdx: number
  birthNakPada: number
  chart: ChartOutput
  planetPos: Placement[]
  userPlan: UserPlan
}) {
  return (
    <div className={styles.stack}>
      {subTab === 'navtara' && <NakshatraNavtaraTab chart={chart} birthNakIdx={birthNakIdx} />}
      {subTab === 'taramandal' && <NakshatraTaramandalTab chart={chart} />}
      {subTab === 'bestdays' && <BestDaysTab birthNakIdx={birthNakIdx} chart={chart} />}
      {subTab === 'muhurta' && <MuhurtaTab nakIdx={birthNakIdx} />}
      {subTab === 'panchaka' && <PanchakaTab grahas={chart.grahas} />}
      {subTab === 'planet' && <PlanetTab positions={planetPos} chart={chart} moonNakIdx={birthNakIdx} />}
      {subTab === 'compat' && <CompatTab birthNakIdx={birthNakIdx} />}
      {subTab === 'remedies' && <RemediesTab nakIdx={birthNakIdx} />}
      {subTab === 'profession' && <NakshatraProfessionTab chart={chart} birthNakIdx={birthNakIdx} birthNakPada={birthNakPada} />}
      {subTab === 'medical' && <NakshatraMedicalTab chart={chart} birthNakIdx={birthNakIdx} />}
      {subTab === 'journey' && <NakshatraJourneyTab chart={chart} />}
      {EXTRA_TABS.has(subTab) && (
        <NakshatraExtrasTab chart={chart} userPlan={userPlan} section={subTab as NakshatraExtrasSection} />
      )}
      {SYSTEM_TABS.has(subTab) && (
        <NakshatraSystemTab chart={chart} userPlan={userPlan} section={subTab as NakshatraSystemSection} />
      )}
    </div>
  )
}
