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
import { cn } from '@/lib/ui/cn'
import { SBCStockPanel, SBCAdvancedPanel, fmtDate } from './sbcShared'
import { useSbcPage } from './useSbcPage'
import { SbcLeftPanel } from './SbcLeftPanel'
import { SbcCenterColumn } from './SbcCenterColumn'
import { SbcRightPanel } from './SbcRightPanel'
import { SbcAdvisor } from './SbcAdvisor'
import css from './SbcPage.module.css'

const TITHI_TONE: Record<string, string> = {
  best: css.tqBest,
  good: css.tqGood,
  bad: css.tqBad,
  special: css.tqSpecial,
  // default / unknown → neutral (#c9a84c); missing tithi skipped in render
}

export default function SBCPage() {
  const s = useSbcPage()
  const { t, tu, hi, canUseSbc, showFull, grid, transitDate, transitRaw, isMobile, mobileView, natalGrahas, birthNakIdx, analysis, tithi, pulse, mobileTabs, showExtendedSection, showFreeBirthCard, handleMobileTab } = s
  const tithiTone = tithi
    ? (TITHI_TONE[tithi.quality] ?? css.tqNeutral)
    : css.tqNone

  return (
    <div className={cn(css.root, isMobile && css.mobile)}>

      {/* ── Header ── */}
      <header className={css.header}>
        <div className={css.brandRow}>
          <Link href="/" className={css.brandLink}>
            <Image src="/veda-icon.png" alt="Vedaansh" width={20} height={20} className={css.brandIcon} />
            <span className={css.brandName}>Vedaansh</span>
          </Link>
          <span className={css.pipe}>|</span>
          <span className={css.pageBrand}>{t('page.brand')}</span>
          {analysis?.birthNakAffected && (
            <span className={css.afflicted}>{t('page.birthAfflicted')}</span>
          )}
        </div>
        <nav className={css.headerNav}>
          {!isMobile && <Link href="/muhurta" className={css.muhurtaLink}>{t('page.muhurta')}</Link>}
        </nav>
      </header>

      <main className={css.main}>

        {/* ── Page title + tithi strip ── */}
        <div className={css.titleRow}>
          <div>
            <h1 className={css.title}>
              {t('page.title')}
            </h1>
            <p className={css.subtitle}>
              {t('page.subtitle')}
            </p>
          </div>

          {/* Tithi & Date strip */}
          <div className={css.tithiStrip}>
            {tithi && (
              <div className={cn(css.tithiPill, tithiTone)}>
                <span className={css.tithiName}>{tithi.name}</span>
                <span className={css.tithiDot}>·</span>
                <span className={css.tithiPaksha}>{tithi.paksha === 'shukla' ? t('page.shukla') : t('page.krishna')} {t('page.paksha')}</span>
                <span className={css.tithiQuality}>{tithi.quality}</span>
              </div>
            )}
            <div className={css.dateLabel}>{fmtDate(transitDate)}</div>
          </div>
        </div>

        {!showFull && (
          <div className={css.freeGate}>
            <div className={css.freeGateText}>
              <Lock size={14} aria-hidden className={css.lockIcon} />
              {t('page.freePreview')}
            </div>
            <Link href="/pricing" className={css.plansLink}>
              <Button variant="primary" size="sm">{t('page.viewPlans')}</Button>
            </Link>
          </div>
        )}

        {/* ── Three-column layout ── */}
        <div className={css.columns}>

          {showFreeBirthCard && (
            <div className={css.freeBirthWrap}>
              <div className={cn('card', css.freeBirthCard)}>
                <div className={cn('label-caps', css.freeBirthLabel)}>{tu('birthStar')}</div>
                {birthNakIdx !== undefined ? (
                  <div className={css.birthStar}>
                    <span className={css.birthStarIcon}></span>
                    <div>
                      <div className={css.birthStarName}>{hi ? NAKSHATRA_HI[birthNakIdx] : NAKSHATRA_NAMES[birthNakIdx]}</div>
                      <div className={css.birthStarSub}>{tu('janma')}</div>
                    </div>
                  </div>
                ) : (
                  <div className={css.birthStarEmpty}>{tu('loadBirthStar')}</div>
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
      <section className={css.extSection}>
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
      <section className={css.extSection}>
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

      <footer className={css.footer}>
        {tu('footer')} <span className={css.footerBrand}>Vedaansh Platform</span>
      </footer>
    </div>
  )
}
