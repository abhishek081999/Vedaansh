'use client'
// Part of the Ashtakavarga insights panel. Reads what it needs from useAshtakavargaInsights().
import { Sparkles, Briefcase } from 'lucide-react'
import type { GrahaId } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { GRAHA_HI } from '@/i18n/jyotish'
import { SectionHead, YogaCard, MiniMetric } from './ashtakavargaInsightsShared'
import type { AshtakavargaInsightsState } from './useAshtakavargaInsights'
import type { AshtakavargaInsightsView } from './ashtakavargaInsightsView'

/** Timing sub-tab: life stages and transits. */
export function AshtakavargaTimingTab({ s, insights }: { s: AshtakavargaInsightsState; r: AshtakavargaInsightsView; insights: NonNullable<AshtakavargaInsightsState['insights']> }) {
  const { t, hi, subTab } = s
  return (
    <>
      {subTab === 'timing' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead
              title={t('insights.yogasTitle')}
              subtitle={t('insights.yogasSub')}
              icon={<Sparkles size={16} />}
            />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '0.55rem',
              }}
            >
              <YogaCard
                active={insights.yogas.growthAt37}
                title={t('insights.growthTitle')}
                detail={t('insights.growthDetail')}
              />
              <YogaCard
                active={insights.yogas.wealthAt40}
                title={t('insights.wealthTitle')}
                detail={t('insights.wealthDetail')}
              />
              <YogaCard
                active={insights.yogas.strongLagna}
                title={t('insights.lagnaTitle')}
                detail={t('insights.lagnaDetail')}
              />
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '0.75rem',
            }}
          >
            <div className="card" style={{ padding: '1rem' }}>
              <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-muted)' }}>
                {t('insights.troubled')}
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--rose)', marginTop: 4, lineHeight: 1 }}>
                {insights.ages.saturnChallengeAge != null ? `~${insights.ages.saturnChallengeAge}` : '—'}
              </div>
              <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {insights.ages.saturnHouse != null
                  ? t('insights.troubledBody', {
                      house: insights.ages.saturnHouse,
                      raw: insights.ages.saturnChallengeRaw != null
                        ? ` (= ${insights.ages.saturnChallengeRaw.toFixed(2)})`
                        : '',
                    })
                  : t('insights.saturnMissing')}
              </p>
            </div>

            <div className="card" style={{ padding: '1rem' }}>
              <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-muted)' }}>
                {t('insights.prosperous')}
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--teal)', marginTop: 4, lineHeight: 1 }}>
                {insights.ages.jupiterVenusProsperityAge != null
                  ? `~${insights.ages.jupiterVenusProsperityAge}`
                  : '—'}
              </div>
              <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {insights.ages.jupiterHouse != null && insights.ages.venusHouse != null
                  ? t('insights.prosperousBody', {
                      ju: insights.ages.jupiterHouse,
                      ve: insights.ages.venusHouse,
                      raw: insights.ages.jupiterVenusProsperityRaw != null
                        ? ` (= ${insights.ages.jupiterVenusProsperityRaw.toFixed(2)})`
                        : '',
                    })
                  : t('insights.juveMissing')}
              </p>
            </div>
          </div>

          <div className="card" style={{ padding: '1rem' }}>
            <SectionHead
              title={t('insights.promoTitle')}
              subtitle={t('insights.promoSub')}
              icon={<Briefcase size={16} />}
            />
            {insights.promotion ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '0.75rem',
                  alignItems: 'stretch',
                }}
              >
                <div
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--r-md)',
                    border: '1px solid var(--gold)',
                    background: 'linear-gradient(160deg, var(--gold-faint), var(--surface-1))',
                  }}
                >
                  <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, letterSpacing: 0, textTransform: 'none', color: 'var(--text-muted)' }}>
                    {t('insights.target')}
                  </div>
                  <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, color: 'var(--text-gold)', marginTop: 4 }}>
                    {insights.promotion.targetNakshatraName}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.45 }}>
                    {t('insights.watchLords', {
                      sun: hi ? GRAHA_HI.Su : GRAHA_NAMES.Su,
                      lord: hi
                        ? (GRAHA_HI[insights.promotion.tenthLord as GrahaId] ?? insights.promotion.tenthLord)
                        : (GRAHA_NAMES[insights.promotion.tenthLord as GrahaId] ?? insights.promotion.tenthLord),
                    })}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.45rem' }}>
                  <MiniMetric label={t('insights.sumLabel')} value={String(insights.promotion.sum)} />
                  <MiniMetric label={t('insights.janmaLabel')} value={String(insights.promotion.janmaNakshatraNumber)} />
                  <MiniMetric label={t('insights.remainder')} value={String(insights.promotion.remainder)} />
                  <div style={{ gridColumn: '1 / -1', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.45, paddingTop: 2 }}>
                    {t('insights.housePair', { h10: insights.houseSav[9], h6: insights.houseSav[5] })}
                  </div>
                </div>
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {t('insights.promoMissing')}
              </p>
            )}
          </div>
        </div>
      ) : null}
    </>
  )
}
