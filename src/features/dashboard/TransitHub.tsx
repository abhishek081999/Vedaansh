// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/TransitHub.tsx
//  Unified Transit workspace — free core + Gold advanced tools
// ─────────────────────────────────────────────────────────────

'use client'

import { Link } from '@/i18n/navigation'
import React, { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { useChart } from '@/components/providers/ChartProvider'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { cn } from '@/lib/ui/cn'
import css from './transit-hub.module.css'
import type { GrahaData, UserPlan } from '@/types/astrology'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const TransitTimeline = dynamic(
  () => import('@/features/transit/TransitTimeline').then(m => m.TransitTimeline),
  { ssr: false, loading: panelLoading },
)
const TransitScrubber = dynamic(
  () => import('@/features/dashboard/TransitScrubber').then(m => m.TransitScrubber),
  { ssr: false, loading: panelLoading },
)
const SadeSatiPanel = dynamic(
  () => import('@/features/dashboard/SadeSatiPanel').then(m => m.SadeSatiPanel),
  { ssr: false, loading: panelLoading },
)
const TransitAspectsPanel = dynamic(
  () => import('@/features/dashboard/TransitAspectsPanel').then(m => m.TransitAspectsPanel),
  { ssr: false, loading: panelLoading },
)
const NadiTriggersPanel = dynamic(
  () => import('@/features/dashboard/NadiTriggersPanel').then(m => m.NadiTriggersPanel),
  { ssr: false, loading: panelLoading },
)
const TransitBiWheelPanel = dynamic(
  () => import('@/features/dashboard/TransitBiWheelPanel').then(m => m.TransitBiWheelPanel),
  { ssr: false, loading: panelLoading },
)
const TransitCalendarPanel = dynamic(
  () => import('@/features/dashboard/TransitCalendarPanel').then(m => m.TransitCalendarPanel),
  { ssr: false, loading: panelLoading },
)
const TransitForecastPanel = dynamic(
  () => import('@/features/dashboard/TransitForecastPanel').then(m => m.TransitForecastPanel),
  { ssr: false, loading: panelLoading },
)
const EclipseImpactPanel = dynamic(
  () => import('@/features/dashboard/EclipseImpactPanel').then(m => m.EclipseImpactPanel),
  { ssr: false, loading: panelLoading },
)
const TransitOverview = dynamic(
  () => import('@/features/transit/TransitOverview').then(m => m.TransitOverview),
  { ssr: false, loading: panelLoading },
)
const MoonTransitPanel = dynamic(
  () => import('@/features/dashboard/MoonTransitPanel').then(m => m.MoonTransitPanel),
  { ssr: false, loading: panelLoading },
)

export type TransitHubTab = 'overview' | 'roadmap' | 'forecast' | 'scrubber' | 'moon' | 'sade-sati' | 'aspects' | 'nadi' | 'biwheel' | 'calendar' | 'eclipses'

const GOLD_TABS = new Set<TransitHubTab>(['forecast', 'sade-sati', 'aspects', 'nadi', 'biwheel', 'calendar'])

type TabGroup = 'start' | 'now' | 'gochar' | 'timing'

const TAB_CONFIG: Array<{ id: TransitHubTab; href: string; group: TabGroup; gold?: boolean }> = [
  { id: 'overview', href: '/transit/overview', group: 'start' },
  { id: 'scrubber', href: '/transit/scrubber', group: 'now' },
  { id: 'biwheel', href: '/transit/biwheel', group: 'now', gold: true },
  { id: 'moon', href: '/transit/moon', group: 'now' },
  { id: 'forecast', href: '/transit/forecast', group: 'gochar', gold: true },
  { id: 'sade-sati', href: '/transit/sade-sati', group: 'gochar', gold: true },
  { id: 'aspects', href: '/transit/aspects', group: 'gochar', gold: true },
  { id: 'nadi', href: '/transit/nadi', group: 'gochar', gold: true },
  { id: 'roadmap', href: '/transit/roadmap', group: 'timing' },
  { id: 'calendar', href: '/transit/calendar', group: 'timing', gold: true },
  { id: 'eclipses', href: '/transit/eclipses', group: 'timing' },
]

const GROUPS: TabGroup[] = ['start', 'now', 'gochar', 'timing']

interface TransitHubProps {
  tab: TransitHubTab
}

function wrapGold(userPlan: UserPlan, featureName: string, children: React.ReactNode) {
  return (
    <PlanGate userPlan={userPlan} required="gold" featureName={featureName}>
      {children}
    </PlanGate>
  )
}

export function TransitHub({ tab }: TransitHubProps) {
  const t = useTranslations('transit.hub')
  const { chart, openBirthForm } = useChart()
  const { data: session, status } = useSession()
  // The four preview tabs need a session (Free gets a server preview); signed out, show the lock.
  const previewTab = (kind: 'forecast' | 'aspects' | 'nadi' | 'calendar', panelNode: React.ReactNode) =>
    status === 'unauthenticated'
      ? wrapGold(userPlan, t(`gates.${kind}`), <div className="card" style={{ padding: '1.5rem', minHeight: 160 }}>{t('teaser.signIn')}</div>)
      : panelNode
  const userPlan = (session?.user?.plan ?? 'free')
  const [, setTransitGrahas] = useState<GrahaData[] | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  const tabs = useMemo(
    () =>
      TAB_CONFIG.map(row => ({
        ...row,
        label: t(`tabs.${row.id}.label`),
        blurb: t(`tabs.${row.id}.blurb`),
      })),
    [t],
  )

  React.useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  if (!chart) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem' }}>
        <div className="card" style={{ maxWidth: '500px', width: '100%', textAlign: 'center', padding: '3rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)', color: 'var(--text-gold)', marginBottom: '1rem' }}>
            {t('emptyTitle')}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', lineHeight: 1.6 }}>
            {t('emptyBody')}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '0.75rem 2rem' }}
            onClick={openBirthForm}
          >
            {t('enterBirth')}
          </button>
          <div style={{ marginTop: '1rem' }}>
            <Link href="/?new=true" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {t('orHome')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const active = tabs.find(row => row.id === tab) ?? tabs[0]
  const wide = tab === 'overview' || tab === 'forecast' || tab === 'scrubber' || tab === 'moon' || tab === 'biwheel' || tab === 'calendar'

  let body: React.ReactNode = null
  if (tab === 'overview') {
    body = <TransitOverview chart={chart} userPlan={userPlan} />
  } else if (tab === 'roadmap') {
    body = (
      <div className="card" style={{ padding: isMobile ? '1.25rem 1rem' : '2rem 2.5rem' }}>
        <TransitTimeline
          ascRashi={chart.lagnas.ascRashi}
          vimshottari={chart.dashas?.vimshottari}
        />
      </div>
    )
  } else if (tab === 'forecast') {
    // Free: the panel gets a preview from the API and shows TransitTeaser.
    body = previewTab('forecast', (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <TransitForecastPanel chart={chart} />
      </div>
    ))
  } else if (tab === 'scrubber') {
    body = <TransitScrubber natalChart={chart} onTransitChange={setTransitGrahas} />
  } else if (tab === 'moon') {
    body = (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <MoonTransitPanel natalChart={chart} />
      </div>
    )
  } else if (tab === 'eclipses') {
    body = (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <EclipseImpactPanel chart={chart} />
      </div>
    )
  } else if (tab === 'sade-sati') {
    body = wrapGold(userPlan, t('gates.sadeSati'), (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <SadeSatiPanel chart={chart} />
      </div>
    ))
  } else if (tab === 'aspects') {
    // Free: the panel gets a preview from the API and shows TransitTeaser.
    body = previewTab('aspects', (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <TransitAspectsPanel chart={chart} />
      </div>
    ))
  } else if (tab === 'nadi') {
    // Free: the panel gets a preview from the API and shows TransitTeaser.
    body = previewTab('nadi', (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <NadiTriggersPanel chart={chart} />
      </div>
    ))
  } else if (tab === 'biwheel') {
    body = wrapGold(userPlan, t('gates.biwheel'), (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <TransitBiWheelPanel chart={chart} />
      </div>
    ))
  } else if (tab === 'calendar') {
    // Free: the panel gets a preview from the API and shows TransitTeaser.
    body = previewTab('calendar', (
      <div className="card" style={{ padding: isMobile ? '1rem' : '1.5rem 1.75rem' }}>
        <TransitCalendarPanel chart={chart} />
      </div>
    ))
  }

  return (
    <div className={cn('fade-up', css.workspace)}>
      <aside className={css.side}>
        <div className={css.sideHead}>
          <h1 className={css.title}>{t('title')}</h1>
          <p className={css.subtitle}>{t('subtitle')}</p>
        </div>
        <nav aria-label={t('navAriaLabel')} className={css.nav}>
          {GROUPS.map(group => (
            <div key={group} className={css.group}>
              <span className={css.groupLabel}>{t(`groups.${group}`)}</span>
              {tabs.filter(row => row.group === group).map(row => {
                const selected = row.id === tab
                return (
                  <Link
                    key={row.id}
                    href={row.href}
                    aria-current={selected ? 'page' : undefined}
                    className={cn(css.navItem, selected && css.navItemActive)}
                  >
                    <span>{row.label}</span>
                    {row.gold && <span className={css.gold} title={t('goldSuffix').replace(/^\s*·\s*/, '')}>✦</span>}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>
      </aside>

      <main className={css.main} data-wide={wide || undefined}>
        <header className={css.mainHead}>
          <h2 className={css.mainTitle}>{active.label}</h2>
          <p className={css.blurb}>
            {active.blurb}
            {GOLD_TABS.has(tab) ? t('goldSuffix') : ''}
          </p>
        </header>
        {body}
      </main>
    </div>
  )
}
