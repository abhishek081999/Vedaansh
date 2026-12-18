'use client'
// Region of the compare page. Reads what it needs from useComparePage().
import { Link } from '@/i18n/navigation'
import { Lock } from 'lucide-react'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import type { ComparePageState } from './useComparePage'

/** Guna score and verdict at the top of the match results. */
export function CompareScoreCard({ s, chartA, chartB, ashtakootScore, verdict }: { s: ComparePageState; chartA: NonNullable<ComparePageState['chartA']>; chartB: NonNullable<ComparePageState['chartB']>; ashtakootScore: NonNullable<ComparePageState['ashtakootScore']>; verdict: NonNullable<ComparePageState['verdict']> }) {
  const { t, hi, status, fullMilan, savingMilan, saveMessage, saveMilan, openMilanPrintPage } = s
  return (
    <>
      <div style={{ 
              background: 'var(--surface-1)', 
              borderRadius: 'var(--r-xl)', 
              padding: '2.5rem', 
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
            }}>
              {/* Decorative elements */}
              <div style={{ position: 'absolute', top: -50, right: -50, width: 200, height: 200, background: verdict.color, opacity: 0.05, filter: 'blur(60px)', borderRadius: '50%' }} />
              <div style={{ position: 'absolute', bottom: -50, left: -50, width: 200, height: 200, background: verdict.color, opacity: 0.05, filter: 'blur(60px)', borderRadius: '50%' }} />

              <div className="compare-score-row">
                <div className="compare-score-side is-a">
                  <div className="compare-score-name" style={{ color: 'var(--text-gold)' }}>{chartA.meta.name}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{(hi ? NAKSHATRA_HI : NAKSHATRA_NAMES)[Math.floor((chartA.grahas.find(g => g.id === 'Mo')?.totalDegree ?? 0) / (360 / 27))]}</div>
                </div>
                
                {/* Score Circle */}
                <div style={{ position: 'relative', width: 140, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   <svg width="140" height="140" viewBox="0 0 140 140">
                      <circle cx="70" cy="70" r="64" fill="none" stroke="var(--surface-3)" strokeWidth="8" />
                      <circle cx="70" cy="70" r="64" fill="none" stroke={verdict.color} strokeWidth="8" 
                              strokeDasharray={402} 
                              strokeDashoffset={402 - (402 * ashtakootScore.total) / 36}
                              strokeLinecap="round"
                              style={{ transition: 'stroke-dashoffset 1.5s ease-out' }}
                              transform="rotate(-90 70 70)" />
                   </svg>
                   <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <span style={{ fontSize: '2.5rem', fontWeight: 600, color: verdict.color, lineHeight: 1 }}>{ashtakootScore.total}</span>
                      <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: 0 }}>{t('score.outOf36')}</span>
                   </div>
                </div>

                <div className="compare-score-side is-b">
                  <div className="compare-score-name" style={{ color: 'var(--accent)' }}>{chartB.meta.name}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{(hi ? NAKSHATRA_HI : NAKSHATRA_NAMES)[Math.floor((chartB.grahas.find(g => g.id === 'Mo')?.totalDegree ?? 0) / (360 / 27))]}</div>
                </div>
              </div>

              <div style={{ maxWidth: 560 }}>
                <h2 style={{ fontSize: 'var(--text-3xl)', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{verdict.icon} {verdict.label}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-base)', lineHeight: 1.5 }}>{verdict.sub}</p>
                <p style={{ margin: '0.75rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {ashtakootScore.eligibility.label}
                </p>
                <p style={{ margin: '0.55rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  {t.rich('score.relationshipHint', {
                    link: (chunks) => (
                      <Link href="/relationship" style={{ color: 'var(--text-gold)', fontWeight: 600 }}>
                        {chunks}
                      </Link>
                    ),
                  })}
                </p>
              </div>

              <div className="no-print" style={{ display: 'flex', justifyContent: 'center', gap: '0.6rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void saveMilan()}
                  disabled={savingMilan}
                  style={{ fontSize: 'var(--text-ui)' }}
                >
                  {savingMilan ? t('save.saving') : t('save.saveButton')}
                </button>
                {fullMilan && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => void openMilanPrintPage()}
                    style={{ fontSize: 'var(--text-ui)', gap: '0.4rem' }}
                  >
                    {t('print.allSections')}
                  </button>
                )}
                {!fullMilan && (
                  <Link href="/pricing" className="btn" data-upgrade-source="milan_print"
                    style={{ fontSize: 'var(--text-ui)', gap: '0.4rem', display: 'inline-flex', alignItems: 'center' }}>
                    <Lock size={12} aria-hidden /> {t('print.allSectionsGold')}
                  </Link>
                )}
              </div>
              {saveMessage && (
                <p className="no-print" style={{ margin: '0.75rem 0 0', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {saveMessage}{' '}
                  {status !== 'authenticated' && (
                    <Link href="/login?callbackUrl=/compare" style={{ color: 'var(--text-gold)' }}>{t('save.signIn')}</Link>
                  )}
                  {saveMessage === t('save.saved') && (
                    <Link href="/my/charts" style={{ color: 'var(--text-gold)' }}>{t('save.openMyCharts')}</Link>
                  )}
                </p>
              )}
            </div>
    </>
  )
}
