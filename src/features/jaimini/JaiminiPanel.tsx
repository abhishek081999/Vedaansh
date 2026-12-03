'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/jaimini/JaiminiPanel.tsx
//  Jaimini workspace (/jaimini): chara karakas, arudhas, argala, yogas, dashas.
//  State: useJaiminiPanel. Tabs live in the Jaimini*Tab region files.
// ─────────────────────────────────────────────────────────────
import { MobileBottomNavShell } from '@/components/ui/MobileBottomNavShell'
import { cn } from '@/lib/ui/cn'
import styles from './JaiminiPanel.module.css'
import { JaiminiInfoTab } from '@/features/jaimini/JaiminiInfoTab'
import { JaiminiPanelProps, JaiminiFactStrip } from './jaiminiShared'
import { useJaiminiPanel } from './useJaiminiPanel'
import { JaiminiChartColumn } from './JaiminiChartColumn'
import { JaiminiEssenceTab } from './JaiminiEssenceTab'
import { JaiminiCoreTabs } from './JaiminiCoreTabs'
import { JaiminiArgalaTab } from './JaiminiArgalaTab'
import { JaiminiIntelligenceTab } from './JaiminiIntelligenceTab'
import { JaiminiLaterTabs } from './JaiminiLaterTabs'

function JaiminiPanel(props: JaiminiPanelProps) {
  const s = useJaiminiPanel(props)
  const { chart, t, activeTab, setActiveTab, isMobile, isTinyMobile, panelRef, tabContentRef, setMobileScrollNonce, tabs, mobileTabs, panelPad } = s


  return (
    <div
      ref={panelRef}
      className={cn('fade-up jaimini-panel', styles.root)}
      style={{
        paddingBottom: isMobile ? '6rem' : undefined,
      }}
    >
      <JaiminiFactStrip chart={chart} />

      <div className={styles.mainGrid}>
        <JaiminiChartColumn s={s} />

        {/* RIGHT: Analysis panels */}
        <div
          ref={tabContentRef}
          className={cn('card-glass', styles.colData)}
          style={{
            padding: panelPad,
            borderRadius: 'var(--r-md)',
            background: 'var(--surface-1)',
            border: isTinyMobile ? 'none' : '1px solid var(--border-soft)',
            boxShadow: 'none',
          }}
        >
          {isMobile && (
            <h2 className={styles.mobileTitle}>
              {tabs.find(tab => tab.id === activeTab)?.label ?? t('tabs.fallback')}
            </h2>
          )}
          {!isMobile && (
            <nav className={cn(styles.tabNav, 'scrollbar-hide')}>
              {tabs.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={cn(styles.tabBtn, activeTab === t.id && styles.tabBtnActive)}
                  title={t.label}
                >
                  <t.Icon size={15} strokeWidth={activeTab === t.id ? 2.25 : 2} />
                  {t.short}
                </button>
              ))}
            </nav>
          )}

          <div
              key={activeTab}
              className={cn(styles.tabContent, 'fade-up')}
            >
              <JaiminiEssenceTab s={s} />

              <JaiminiCoreTabs s={s} />

              <JaiminiArgalaTab s={s} />

              {activeTab === 'info' && (
                <JaiminiInfoTab isMobile={isMobile} />
              )}

              <JaiminiIntelligenceTab s={s} />

              <JaiminiLaterTabs s={s} />
          </div>
        </div>
      </div>

      {isMobile && (
        <MobileBottomNavShell
          ariaLabel={t('chart.mobileNav')}
          compact
          tabs={mobileTabs.map(({ id, icon, label }) => ({
            id,
            icon,
            label,
            active: activeTab === id,
            onClick: () => {
              if (activeTab === id) setMobileScrollNonce((n) => n + 1)
              else setActiveTab(id)
            },
          }))}
        />
      )}
    </div>
  )
}

export default JaiminiPanel
