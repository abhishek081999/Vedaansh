'use client'
// src/features/milan/ComparePage.tsx — Kundali matching and comparison (/compare).
// State: useComparePage. Regions: CompareSecondPerson, CompareScoreCard,
// CompareVerdictView, ComparePeopleView, CompareChartsView.
import { interactiveTransition } from '@/lib/ui/transitions'
import { Suspense } from 'react'
import React from 'react'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { BirthForm, PartnerCompatPanel, SavedChartSelector, View } from './compareShared'
import { useComparePage } from './useComparePage'
import { CompareSecondPerson } from './CompareSecondPerson'
import { CompareScoreCard } from './CompareScoreCard'
import { CompareVerdictView } from './CompareVerdictView'
import { ComparePeopleView } from './ComparePeopleView'
import { CompareChartsView } from './CompareChartsView'

function CompareContent() {
  const s = useComparePage()
  const { t, fullMilan, step, setStep, chartA, setChartA, chartB, view, selectorFor, loadingChart, loadError, openingSaved, handleViewChange, openSelector, closeSelector, handleSelectSaved, ashtakootScore, verdict, openMilanPrintPage } = s


  return (
    <div style={{ flex: '1 0 auto', width: '100%', minHeight: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)', paddingBottom: '4rem' }}>
      <main className="compare-main" style={{ maxWidth: 1200, margin: '0 auto', width: '100%', padding: '0 1rem' }}>
        
        {/* Navigation / Steps */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'center', margin: '2rem 0' }}>
          <div className="compare-steps" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--surface-1)', padding: '0.5rem 1rem', borderRadius: '99px', border: '1px solid var(--border)' }}>
            {([
              { s: 'a' as const, l: t('steps.person1'), done: step !== 'a' },
              { s: 'b' as const, l: t('steps.person2'), done: step === 'done' },
              { s: 'done' as const, l: t('steps.matchResult'), done: false },
            ]).map(({ s, l, done }, i, arr) => (
              <React.Fragment key={s}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0, whiteSpace: 'nowrap', color: step === s ? 'var(--text-gold)' : done ? 'var(--teal)' : 'var(--text-muted)', fontWeight: step === s || done ? 700 : 400, fontSize: '0.8rem' }}>
                  <span style={{ width: 20, height: 20, borderRadius: '50%', background: step === s ? 'var(--gold)' : done ? 'var(--teal)' : 'var(--surface-3)', color: step === s || done ? '#000' : 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem' }}>{done ? '✓' : i + 1}</span>
                  {l}
                </div>
                {i < arr.length - 1 && <div style={{ width: 24, height: 1, background: 'var(--border)' }} />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Saved Chart Selector Modal — portaled; loading fallback covers chunk delay */}
        {selectorFor && (
          <SavedChartSelector
            onClose={closeSelector}
            onSelect={handleSelectSaved}
          />
        )}

        {openingSaved && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 1rem' }}>
            <VedaanshLoader message={t('loader.openingSaved')} />
          </div>
        )}

        {/* Input Forms */}
        {!openingSaved && step === 'a' && (
          <div className="fade-up" style={{ maxWidth: 500, margin: '0 auto' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontFamily: 'var(--font-display)', fontWeight: 600 }}>{t('form.enterPerson1')}</h2>
            <div className="card" style={{ padding: '2rem', position: 'relative' }}>
              {loadingChart && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(2px)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--r-xl)' }}>
                   <div className="spin-loader" style={{ width: 30, height: 30 }} />
                </div>
              )}
              {loadError && (
                <div role="alert" style={{ marginBottom: '1rem', padding: '0.65rem 0.85rem', background: 'rgba(212,120,138,0.1)', border: '1px solid rgba(212,120,138,0.3)', borderRadius: 8, color: 'var(--rose)', fontSize: '0.8rem' }}>
                  {loadError}
                </div>
              )}
              <div style={{ marginBottom: '1.5rem' }}>
                <button 
                  type="button"
                  onClick={() => openSelector('a')}
                  className="btn btn-secondary w-full"
                  style={{ width: '100%', justifyContent: 'center', gap: '0.5rem', borderStyle: 'dashed' }}
                >
                  {t('form.selectFromCharts')}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', margin: '1rem 0' }}>
                  <div style={{ flex: 1, height: 1, background: 'var(--border-soft)' }} />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('form.orManual')}</span>
                  <div style={{ flex: 1, height: 1, background: 'var(--border-soft)' }} />
                </div>
              </div>
              <BirthForm onResult={d => { setChartA(d); setStep('b') }} />
            </div>
          </div>
        )}

        <CompareSecondPerson s={s} />

        {/* Match Results */}
        {step === 'done' && chartA && chartB && ashtakootScore && verdict && (
          <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Premium Score Card */}
            <CompareScoreCard s={s} chartA={chartA} chartB={chartB} ashtakootScore={ashtakootScore} verdict={verdict} />

            {/* View Tabs */}
            <div className="compare-tabs no-print" style={{ display: 'flex', flexWrap: 'nowrap', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
              {([
                ['verdict', t('tabs.summary')],
                ['match', t('tabs.matchReading')],
                ['partners', t('tabs.partners')],
                ['people', t('tabs.eachChart')],
                ['charts', t('tabs.charts')],
              ] as [View, string][]).map(([id, label]) => (
                <button 
                  key={id} 
                  onClick={() => handleViewChange(id)} 
                  style={{ 
                    whiteSpace: 'nowrap',
                    padding: '0.5rem 1.25rem', 
                    background: view === id ? 'var(--surface-3)' : 'transparent',
                    border: 'none',
                    borderBottom: `2px solid ${view === id ? 'var(--text-gold)' : 'transparent'}`,
                    borderRadius: '4px 4px 0 0',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.85rem',
                    fontWeight: view === id ? 700 : 400,
                    color: view === id ? 'var(--text-gold)' : 'var(--text-muted)',
                    transition: interactiveTransition('0.2s')
                  }}
                >
                  {label}
                </button>
              ))}
              {fullMilan && (
                <div style={{ marginLeft: 'auto', flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => void openMilanPrintPage()}
                    style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                  >
                    {t('print.allSections')}
                  </button>
                </div>
              )}
            </div>

            <CompareVerdictView s={s} chartA={chartA} chartB={chartB} ashtakootScore={ashtakootScore} verdict={verdict} />

            {view === 'partners' && <PartnerCompatPanel chartA={chartA} chartB={chartB} />}

            <ComparePeopleView s={s} chartA={chartA} chartB={chartB} ashtakootScore={ashtakootScore} verdict={verdict} />

            <CompareChartsView s={s} chartA={chartA} chartB={chartB} ashtakootScore={ashtakootScore} verdict={verdict} />

          </div>
        )}
      </main>
      
      {/* Footer Branding */}
      <footer className="no-print" style={{ marginTop: 'auto', padding: '3rem 0', textAlign: 'center', borderTop: '1px solid var(--border-soft)', opacity: 0.6 }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: 0 }}>{t('footer.brand')}</div>
        <div style={{ fontSize: '0.65rem', color: 'var(--text-gold)', marginTop: '0.5rem' }}>{t('footer.tagline')}</div>
      </footer>
    </div>
  )
}

export default function ComparePage() {
  return (
    <Suspense fallback={
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <VedaanshLoader />
      </div>
    }>
      <CompareContent />
    </Suspense>
  )
}
