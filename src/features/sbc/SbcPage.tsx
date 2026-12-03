'use client'
/**
 * src/features/sbc/SbcPage.tsx
 * Sarvatobhadra Chakra dashboard (/sbc): birth and name nakshatra on the grid,
 * vedha from transits, life-area tabs, muhurta, remedies, tithi quality and
 * transit / natal tables.
 * State: useSbcPage. Regions: SbcLeftPanel, SbcCenterColumn, SbcRightPanel, SbcAdvisor.
 */
import { Link } from '@/i18n/navigation'
import Image from 'next/image'
import { Lock } from 'lucide-react'
import { MobileBottomNavShell } from '@/components/ui/MobileBottomNavShell'
import { Button } from '@/components/ui/primitives/Button'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { SBCStockPanel, SBCAdvancedPanel, fmtDate } from './sbcShared'
import { useSbcPage } from './useSbcPage'
import { SbcLeftPanel } from './SbcLeftPanel'
import { SbcCenterColumn } from './SbcCenterColumn'
import { SbcRightPanel } from './SbcRightPanel'
import { SbcAdvisor } from './SbcAdvisor'

export default function SBCPage() {
  const s = useSbcPage()
  const { t, tu, hi, canUseSbc, showFull, grid, transitDate, transitRaw, isMobile, mobileView, natalGrahas, birthNakIdx, analysis, tithi, pulse, tithiColor, mobileTabs, showExtendedSection, showFreeBirthCard, handleMobileTab } = s


  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)', paddingBottom: isMobile ? '6rem' : undefined }}>

      {/* ── Header ── */}
      <header style={{
        padding: '0 1.5rem', height: '3.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'var(--header-bg)', borderBottom: '1px solid var(--border-soft)',
        position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(14px)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Image src="/veda-icon.png" alt="Vedaansh" width={20} height={20} style={{ objectFit: 'contain' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--text-gold)', fontSize: '0.9rem' }}>Vedaansh</span>
          </Link>
          <span style={{ color: 'var(--border)' }}>|</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.875rem', fontWeight: 600, color: 'var(--accent)' }}>{t('page.brand')}</span>
          {analysis?.birthNakAffected && (
            <span style={{ fontSize: '0.62rem', padding: '2px 8px', borderRadius: 20, background: 'rgba(232,64,64,0.15)', border: '1px solid rgba(232,64,64,0.35)', color: '#e84040', fontWeight: 600 }}>{t('page.birthAfflicted')}</span>
          )}
        </div>
        <nav style={{ display: 'flex', gap: '0.875rem', alignItems: 'center' }}>
          {!isMobile && <Link href="/muhurta" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('page.muhurta')}</Link>}
        </nav>
      </header>

      <main style={{
        flex: 1, maxWidth: 1500, width: '100%', margin: '0 auto',
        padding: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
        display: 'flex', flexDirection: 'column', gap: '1.25rem',
      }}>

        {/* ── Page title + tithi strip ── */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '0.75rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: isMobile ? '1.4rem' : 'clamp(1.2rem,2.8vw,1.65rem)', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              {t('page.title')}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontStyle: 'normal', margin: '3px 0 0' }}>
              {t('page.subtitle')}
            </p>
          </div>

          {/* Tithi & Date strip */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {tithi && (
              <div style={{ padding: '0.35rem 0.875rem', borderRadius: 20, background: `${tithiColor}15`, border: `1px solid ${tithiColor}35`, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 600, color: tithiColor }}>{tithi.name}</span>
                <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{tithi.paksha === 'shukla' ? t('page.shukla') : t('page.krishna')} {t('page.paksha')}</span>
                <span style={{ fontSize: '0.6rem', padding: '1px 6px', borderRadius: 10, background: `${tithiColor}20`, color: tithiColor, fontWeight: 600 }}>{tithi.quality}</span>
              </div>
            )}
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{fmtDate(transitDate)}</div>
          </div>
        </div>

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
              {t('page.freePreview')}
            </div>
            <Link href="/pricing" style={{ textDecoration: 'none' }}>
              <Button variant="primary" size="sm">{t('page.viewPlans')}</Button>
            </Link>
          </div>
        )}

        {/* ── Three-column layout ── */}
        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '1.25rem', alignItems: 'start' }}>

          {showFreeBirthCard && (
            <div style={{ width: isMobile ? '100%' : 255, flexShrink: 0 }}>
              <div className="card" style={{ padding: '1rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.65rem' }}>{tu('birthStar')}</div>
                {birthNakIdx !== undefined ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.65rem', borderRadius: 10, background: 'rgba(255,215,0,0.08)', border: '1px solid rgba(255,215,0,0.25)' }}>
                    <span style={{ fontSize: '1rem' }}></span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--gold)' }}>{hi ? NAKSHATRA_HI[birthNakIdx] : NAKSHATRA_NAMES[birthNakIdx]}</div>
                      <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{tu('janma')}</div>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>{tu('loadBirthStar')}</div>
                )}
              </div>
            </div>
          )}

          {/* ── LEFT PANEL ── */}
          <SbcLeftPanel s={s} />

          {/* ── CENTER COLUMN — grid always visible on mobile ── */}
          <SbcCenterColumn s={s} />

          {/* ── RIGHT PANEL ── */}
          <SbcRightPanel s={s} />

        </div>
      </main>

      {/* ═══════════════════════════════════════════════════════
           LIFE ADVISOR — Full-width section below the grid
          ═══════════════════════════════════════════════════════ */}
      <SbcAdvisor s={s} />

      {/* ═══════════════════════════════════════════════════════
           ADVANCED ANALYSIS ENGINE — Full-width section
          ═══════════════════════════════════════════════════════ */}
      {canUseSbc && showExtendedSection && (
      <section style={{
        maxWidth: 1500, width: '100%', margin: '0 auto',
        paddingTop: 0,
        paddingRight: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
        paddingBottom: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
        paddingLeft: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
      }}>
        <SBCAdvancedPanel
          grid={grid}
          transitRaw={transitRaw as any}
          natalGrahas={natalGrahas as any}
          analysis={analysis}
          tithi={tithi}
          transitDate={transitDate}
          isMobile={isMobile}
        />
      </section>
      )}

      {canUseSbc && showExtendedSection && (
      <section style={{
        maxWidth: 1500, width: '100%', margin: '0 auto',
        paddingTop: 0,
        paddingRight: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
        paddingBottom: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
        paddingLeft: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
      }}>
        <SBCStockPanel
          pulse={pulse ?? null}
          tithi={tithi}
          transitDate={transitDate}
          transitRaw={transitRaw as any}
          analysis={analysis ?? null}
        />
      </section>
      )}

      {canUseSbc && isMobile && (
        <MobileBottomNavShell
          ariaLabel={tu('mobileNav')}
          compact
          tabs={mobileTabs.map(({ id, icon, label }) => ({
            id,
            icon,
            label,
            active: mobileView === id,
            onClick: () => handleMobileTab(id),
          }))}
        />
      )}

      <footer style={{ padding: '1.25rem', textAlign: 'center', opacity: 0.45, fontSize: '0.72rem', borderTop: '1px solid var(--border-soft)' }}>
        {tu('footer')} <span style={{ color: 'var(--text-gold)' }}>Vedaansh Platform</span>
      </footer>
    </div>
  )
}
