'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { Link } from '@/i18n/navigation'
import { VedicSectionHeader } from '@/components/ui/VedicSectionHeader'
import { LandingShell } from '@/features/home/LandingShell'
import { LandingPremiumHero } from '@/features/home/LandingPremiumHero'
import { LandingExplore } from '@/features/home/LandingExplore'
import landingStyles from '@/features/home/LandingSections.module.css'
import { LandingSection } from '@/features/home/LandingSection'
import { LandingStickyMobileCta, AboutPreview, LandingWorkspaceShowcase, LandingAudience, LandingTestimonials, LandingPlans, LandingGuides, LandingAppGuide, LandingInstallStrip, DailyHoroscope } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'

/** Landing page shown when no chart is open. */
export function HomeLanding({ s }: { s: HomeWorkspace; r: DashboardRenderers }) {
  const { status, isFormOpen, tHome, defaultChart, openAstrologyApp, openSectionWithChartGate, openMyDefaultChart, landingWhyVedaansh, landingJourney, landingTrustStats, trackLandingCta } = s
  return (
    <>
      <div key="home-landing" className="landing-page-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          {!isFormOpen && (
            <LandingShell>
              <LandingPremiumHero
                trackLandingCta={trackLandingCta}
                onOpenAstrology={openAstrologyApp}
                onOpenMyChart={openMyDefaultChart}
                showMyChart={status === 'authenticated' && !!defaultChart}
                showMyCharts={status === 'authenticated'}
                withChartGate={openSectionWithChartGate}
              />

              <LandingSection as="section" id="landing-horoscope" className="landing-section-row">
                <DailyHoroscope variant="landing" onNavigate={trackLandingCta} onFindMoonSign={openAstrologyApp} />
              </LandingSection>

              <LandingSection as="section" className="landing-section-row landing-section-row--gold landing-major-sections">
                <LandingExplore trackLandingCta={trackLandingCta} withChartGate={openSectionWithChartGate} />
              </LandingSection>

              <LandingSection as="section" id="landing-app-guide" className="landing-section-row landing-section-row--gold">
                <LandingAppGuide trackLandingCta={trackLandingCta} />
              </LandingSection>

              <LandingSection as="section" className="landing-section-row landing-section-row--gold">
                <LandingWorkspaceShowcase onOpen={() => { trackLandingCta('showcase_calculate'); openAstrologyApp() }} />
              </LandingSection>

              <LandingSection as="section" className="landing-section-row landing-section-row--gold">
                <div className="landing-section-row-content">
                  <VedicSectionHeader
                    kicker={tHome('why.kicker')}
                    title={tHome('why.title')}
                    description={tHome('why.description')}
                    theme="gold"
                  />
                  <div className="landing-premium-pillars" data-stagger>
                    {landingWhyVedaansh.map((item, idx) => {
                      const PillarIcon = item.icon;
                      return (
                        <article key={item.id} className="landing-premium-pillar">
                          <div className="landing-premium-pillar-icon">
                            <PillarIcon size={22} strokeWidth={1.75} />
                          </div>
                          <h3 className="landing-premium-pillar-title">{item.title}</h3>
                          <p className="landing-premium-pillar-desc">{item.detail}</p>
                        </article>
                      )
                    })}
                  </div>
                  <div className="landing-trust-bar" data-stagger>
                    {landingTrustStats.map((stat) => (
                      <div key={stat.id} className="landing-trust-stat">
                        <span className="landing-trust-stat-value">{stat.value}</span>
                        <span className="landing-trust-stat-label">{stat.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </LandingSection>

              <LandingSection as="section" className="landing-section-row landing-section-row--gold landing-flow-card">
                <div className="landing-section-row-content">
                  <VedicSectionHeader
                    kicker={tHome('how.kicker')}
                    title={tHome('how.title')}
                    theme="gold"
                  />
                  <div className="landing-flow-grid landing-flow-grid--animated" data-stagger>
                    {landingJourney.map((item, idx) => (
                      <article key={item.step} className="landing-premium-pillar landing-flow-step">
                        <span className="landing-flow-step-num">{item.step}</span>
                        <h3 className="landing-premium-pillar-title">{item.title}</h3>
                        <p className="landing-premium-pillar-desc">{item.text}</p>
                      </article>
                    ))}
                  </div>
                </div>
              </LandingSection>

              <LandingSection as="section" className="landing-section-row landing-section-row--gold">
                <LandingAudience trackLandingCta={trackLandingCta} withChartGate={openSectionWithChartGate} />
              </LandingSection>

              <LandingTestimonials />

              <LandingSection as="section" id="landing-plans" className="landing-section-row landing-section-row--gold">
                <LandingPlans trackLandingCta={trackLandingCta} />
              </LandingSection>

              <LandingSection as="section" className="landing-section-row landing-section-row--gold">
                <LandingGuides trackLandingCta={trackLandingCta} />
              </LandingSection>

              <LandingSection>
                <LandingInstallStrip trackLandingCta={trackLandingCta} />
              </LandingSection>

              <LandingSection>
                <AboutPreview onCtaClick={() => trackLandingCta('about_preview_read_more')} />
              </LandingSection>

              <LandingSection as="section" id="landing-cta-band" className={`landing-cta-band landing-premium-cta ${landingStyles.ctaBand}`}>
                <div>
                  <div className="label-caps landing-premium-cta-kicker">{tHome('ctaBand.kicker')}</div>
                  <h3 className="landing-premium-cta-title">{tHome('ctaBand.title')}</h3>
                  <p className="landing-premium-cta-desc">
                    {tHome('ctaBand.desc')}
                  </p>
                </div>
                <div className="landing-cta-band-actions">
                  <button onClick={() => { trackLandingCta('cta_band_start_now'); openAstrologyApp() }} className="btn btn-primary landing-cta-band-primary">
                    {tHome('ctaBand.primary')}
                  </button>
                  {status === 'authenticated' && (
                    <Link href="/my/charts" onClick={() => trackLandingCta('cta_band_my_charts')} className="btn btn-ghost" style={{ textDecoration: 'none' }}>
                      {tHome('ctaBand.myCharts')}
                    </Link>
                  )}
                </div>
              </LandingSection>

              <LandingStickyMobileCta
                onClick={() => {
                  trackLandingCta('sticky_mobile_start')
                  openAstrologyApp()
                }}
              />
            </LandingShell>
          )}
        </div>
    </>
  )
}
