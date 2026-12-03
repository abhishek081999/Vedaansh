'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/lalKitab/LalKitabPanel.tsx
//  Lal Kitab section: Overview through Tracker. The engine runs in
//  the browser on the chart already loaded; Gold views are gated
//  visually (LalKitabGate).
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  BookOpen, CalendarRange, ClipboardList, Crosshair, Download, Eye, Grid3x3, Home, LayoutDashboard, Link2,
  ListChecks, Orbit, ScrollText, Search, ShieldAlert, Sparkles, Users, History,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { lkAgeYears, lkChartKey, lkYearOfLife, readLalKitab, type LkChartBasis } from '@/lib/engine/lalKitab'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { ChartContextBar } from '@/components/ui/patterns/ChartContextBar'
import { LalKitabChartRail } from '@/features/lalKitab/lalKitab/LalKitabChartRail'
import { LalKitabTeva } from '@/features/lalKitab/lalKitab/LalKitabTeva'
import { LalKitabLearn } from '@/features/lalKitab/lalKitab/LalKitabLearn'
import { LalKitabOverview } from '@/features/lalKitab/lalKitab/LalKitabOverview'
import { LalKitabPlanets } from '@/features/lalKitab/lalKitab/LalKitabPlanets'
import { LalKitabHouses } from '@/features/lalKitab/lalKitab/LalKitabHouses'
import { LalKitabDrishti } from '@/features/lalKitab/lalKitab/LalKitabDrishti'
import { LalKitabCombos } from '@/features/lalKitab/lalKitab/LalKitabCombos'
import { LalKitabPredictions } from '@/features/lalKitab/lalKitab/LalKitabPredictions'
import { LalKitabNishaniyan } from '@/features/lalKitab/lalKitab/LalKitabNishaniyan'
import { LalKitabDoshas } from '@/features/lalKitab/lalKitab/LalKitabDoshas'
import { LalKitabRin } from '@/features/lalKitab/lalKitab/LalKitabRin'
import { LalKitabRemedies } from '@/features/lalKitab/lalKitab/LalKitabRemedies'
import { LalKitabFinder } from '@/features/lalKitab/lalKitab/LalKitabFinder'
import { LalKitabVarshphal } from '@/features/lalKitab/lalKitab/LalKitabVarshphal'
import { LalKitabTimeline } from '@/features/lalKitab/lalKitab/LalKitabTimeline'
import { LalKitabTracker } from '@/features/lalKitab/lalKitab/LalKitabTracker'
import { LalKitabCorrection } from '@/features/lalKitab/lalKitab/LalKitabCorrection'
import styles from './lalKitab/LalKitab.module.css'

type LkView =
  | 'overview' | 'teva' | 'predictions' | 'nishaniyan' | 'doshas' | 'rin'
  | 'upay' | 'finder' | 'planets' | 'houses' | 'drishti' | 'combos'
  | 'varshphal' | 'timeline' | 'tracker' | 'correction' | 'learn'

const VIEWS: { id: LkView; icon: LucideIcon }[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'teva', icon: Grid3x3 },
  { id: 'predictions', icon: ScrollText },
  { id: 'nishaniyan', icon: ListChecks },
  { id: 'correction', icon: Crosshair },
  { id: 'doshas', icon: ShieldAlert },
  { id: 'rin', icon: Users },
  { id: 'upay', icon: Sparkles },
  { id: 'finder', icon: Search },
  { id: 'tracker', icon: ClipboardList },
  { id: 'planets', icon: Orbit },
  { id: 'houses', icon: Home },
  { id: 'drishti', icon: Eye },
  { id: 'combos', icon: Link2 },
  { id: 'varshphal', icon: CalendarRange },
  { id: 'timeline', icon: History },
  { id: 'learn', icon: BookOpen },
]

export interface LalKitabPanelProps {
  chart: ChartOutput
  /** Visual gating for Gold views; the API enforces its own gates. */
  userPlan: UserPlan
}

export function LalKitabPanel({ chart, userPlan }: LalKitabPanelProps) {
  const t = useTranslations('lalKitab.panel')
  const { lang } = useLang()
  const rootRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<LkView>('overview')
  const [basis, setBasis] = useState<LkChartBasis>('lagna')
  const [isMobile, setIsMobile] = useState(false)
  const [exporting, setExporting] = useState(false)
  const ageYears = useMemo(() => lkAgeYears(chart.meta?.birthDate ?? ''), [chart.meta?.birthDate])
  const currentYear = useMemo(() => lkYearOfLife(ageYears), [ageYears])
  const reading = useMemo(
    () => readLalKitab(chart, { lang, ageYears }),
    [chart, lang, ageYears],
  )
  const canExport = planMeetsUiGate(userPlan, 'gold')
  const chartKey = lkChartKey(chart.meta)

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const apply = (width: number) => setIsMobile(width < BREAKPOINTS.md)
    apply(el.getBoundingClientRect().width)
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (typeof width === 'number') apply(width)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /** Switch view from inside a view: show its tab and bring the tab row into sight. */
  function openView(id: LkView) {
    setView(id)
    requestAnimationFrame(() => {
      const tab = document.getElementById(`lk-tab-${id}`)
      tab?.scrollIntoView({ block: 'nearest', inline: 'center' })
      const top = tab?.parentElement?.getBoundingClientRect().top
      if (top !== undefined && top < 0) tab?.parentElement?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
  }

  async function exportPdf() {
    if (!canExport || exporting) return
    // Open the window inside the click, before any await: browsers block
    // windows opened later, after the network round trip.
    const w = window.open('', '_blank')
    if (w) {
      w.document.write(`<!doctype html><meta charset="utf-8"><title>${t('exporting')}</title><p style="font:14px system-ui;padding:2rem">${t('exporting')}</p>`)
    }
    setExporting(true)
    const fail = () => {
      w?.close()
      window.alert(t('exportFail'))
    }
    try {
      const res = await fetch('/api/lal-kitab/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meta: chart.meta }),
      })
      if (!res.ok) {
        fail()
        return
      }
      const html = await res.text()
      if (!w || w.closed) {
        // Popup blocked anyway: save the report as a file instead.
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
        const a = document.createElement('a')
        a.href = url
        a.download = 'lal-kitab.html'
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

  return (
    <div ref={rootRef} className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerActions}>
          <h1 className={styles.title}>{t('title')}</h1>
          {canExport && (
            <button type="button" className={styles.exportBtn} disabled={exporting} onClick={() => void exportPdf()}>
              <Download size={14} aria-hidden />
              {exporting ? t('exporting') : t('exportPdf')}
            </button>
          )}
        </div>
        <p className={styles.lede}>{t('lede')}</p>
      </header>

      <ChartContextBar chart={chart} />

      <div className={styles.tabs} role="tablist" aria-label={t('viewsLabel')}>
        {VIEWS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`lk-tab-${id}`}
            aria-selected={view === id}
            aria-controls={`lk-panel-${id}`}
            className={view === id ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={(e) => {
              setView(id)
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
            }}
          >
            <Icon size={15} aria-hidden />
            {t(`views.${id}`)}
          </button>
        ))}
      </div>

      <div className={styles.workspace}>
        <section id={`lk-panel-${view}`} className={styles.content} role="tabpanel" aria-labelledby={`lk-tab-${view}`}>
          {view === 'overview' && (
            <LalKitabOverview reading={reading} userPlan={userPlan} currentYear={currentYear} onOpen={openView} />
          )}
          {view === 'teva' && <LalKitabTeva chart={chart} reading={reading} basis={basis} />}
          {view === 'predictions' && <LalKitabPredictions reading={reading} userPlan={userPlan} />}
          {view === 'nishaniyan' && <LalKitabNishaniyan reading={reading} chartKey={chartKey} />}
          {view === 'correction' && <LalKitabCorrection chart={chart} reading={reading} userPlan={userPlan} chartKey={chartKey} />}
          {view === 'doshas' && <LalKitabDoshas reading={reading} userPlan={userPlan} />}
          {view === 'rin' && <LalKitabRin reading={reading} userPlan={userPlan} />}
          {view === 'upay' && <LalKitabRemedies reading={reading} userPlan={userPlan} chartKey={chartKey} />}
          {view === 'finder' && <LalKitabFinder reading={reading} userPlan={userPlan} />}
          {view === 'tracker' && <LalKitabTracker chart={chart} reading={reading} userPlan={userPlan} />}
          {view === 'planets' && <LalKitabPlanets reading={reading} userPlan={userPlan} />}
          {view === 'houses' && <LalKitabHouses reading={reading} userPlan={userPlan} />}
          {view === 'drishti' && <LalKitabDrishti reading={reading} userPlan={userPlan} />}
          {view === 'combos' && <LalKitabCombos reading={reading} userPlan={userPlan} />}
          {view === 'varshphal' && (
            <LalKitabVarshphal chart={chart} reading={reading} userPlan={userPlan} currentYear={currentYear} />
          )}
          {view === 'timeline' && (
            <LalKitabTimeline reading={reading} userPlan={userPlan} currentYear={currentYear} />
          )}
          {view === 'learn' && <LalKitabLearn />}
        </section>
        <LalKitabChartRail
          chart={chart}
          reading={reading}
          basis={basis}
          onBasisChange={setBasis}
          compact={isMobile}
        />
      </div>
    </div>
  )
}
