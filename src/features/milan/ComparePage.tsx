'use client'
// src/features/milan/ComparePage.tsx — Kundali matching and comparison (/compare).
// State: useComparePage. Regions: CompareSecondPerson, CompareScoreCard,
// CompareVerdictView, ComparePeopleView, CompareChartsView.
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
import { cn } from '@/lib/ui/cn'
import { Link } from '@/i18n/navigation'
import { Lock } from 'lucide-react'
import css from './ComparePage.module.css'

function CompareContent() {
  const s = useComparePage()
  const { t, fullMilan, step, setStep, chartA, setChartA, chartB, view, selectorFor, loadingChart, loadError, openingSaved, handleViewChange, openSelector, closeSelector, handleSelectSaved, ashtakootScore, verdict, openMilanPrintPage } = s


  return (
    <div className={css.page}>
      <main className={cn('compare-main', css.main)}>
        
        {/* Navigation / Steps */}
        <div className={cn('no-print', css.stepsWrap)}>
          <div className={cn('compare-steps', css.steps)}>
            {([
              { s: 'a' as const, l: t('steps.person1'), done: step !== 'a' },
              { s: 'b' as const, l: t('steps.person2'), done: step === 'done' },
              { s: 'done' as const, l: t('steps.matchResult'), done: false },
            ]).map(({ s, l, done }, i, arr) => (
              <React.Fragment key={s}>
                <div className={cn(css.step, done && css.done, step === s && css.current)}>
                  <span className={css.stepNum}>{done ? '✓' : i + 1}</span>
                  {l}
                </div>
                {i < arr.length - 1 && <div className={css.stepLine} />}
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
          <div className={css.opening}>
            <VedaanshLoader message={t('loader.openingSaved')} />
          </div>
        )}

        {/* Input Forms */}
        {!openingSaved && step === 'a' && (
          <div className={cn('fade-up', css.formWrap)}>
            <h2 className={css.formTitle}>{t('form.enterPerson1')}</h2>
            <div className={cn('card', css.formCard)}>
              {loadingChart && (
                <div className={css.overlay}>
                   <div className={cn('spin-loader', css.spinner)} />
                </div>
              )}
              {loadError && (
                <div role="alert" className={css.error}>
                  {loadError}
                </div>
              )}
              <div className={css.picker}>
                <button 
                  type="button"
                  onClick={() => openSelector('a')}
                  className={cn('btn btn-secondary w-full', css.pickBtn)}
                >
                  {t('form.selectFromCharts')}
                </button>
                <div className={css.or}>
                  <div className={css.orLine} />
                  <span className={css.orText}>{t('form.orManual')}</span>
                  <div className={css.orLine} />
                </div>
              </div>
              <BirthForm onResult={d => { setChartA(d); setStep('b') }} />
            </div>
          </div>
        )}

        <CompareSecondPerson s={s} />

        {/* Match Results */}
        {step === 'done' && chartA && chartB && ashtakootScore && verdict && (
          <div className={cn('fade-up', css.results)}>
            
            {/* Premium Score Card */}
            <CompareScoreCard s={s} chartA={chartA} chartB={chartB} ashtakootScore={ashtakootScore} verdict={verdict} />

            {/* View Tabs */}
            <div className={cn('compare-tabs no-print', css.tabs)}>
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
                  className={cn(css.tab, view === id && css.on)}
                >
                  {label}
                </button>
              ))}
              {fullMilan && (
                <div className={css.printWrap}>
                  <button
                    type="button"
                    className={cn('btn', css.printBtn)}
                    onClick={() => void openMilanPrintPage()}
                  >
                    {t('print.allSections')}
                  </button>
                </div>
              )}
              {!fullMilan && (
                <div className={css.printWrap}>
                  <Link href="/pricing" className={cn('btn', css.printBtn)} data-upgrade-source="milan_print">
                    <Lock size={12} aria-hidden /> {t('print.allSectionsGold')}
                  </Link>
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
      <footer className={cn('no-print', css.footer)}>
        <div className={css.brand}>{t('footer.brand')}</div>
        <div className={css.tagline}>{t('footer.tagline')}</div>
      </footer>
    </div>
  )
}

export default function ComparePage() {
  return (
    <Suspense fallback={
      <div className={css.fallback}>
        <VedaanshLoader />
      </div>
    }>
      <CompareContent />
    </Suspense>
  )
}
