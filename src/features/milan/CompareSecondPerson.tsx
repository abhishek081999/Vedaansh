'use client'
// Region of the compare page. Reads what it needs from useComparePage().
import { BirthForm } from './compareShared'
import type { ComparePageState } from './useComparePage'

/** Step two: the second person's birth form. */
export function CompareSecondPerson({ s }: { s: ComparePageState }) {
  const { t, step, setStep, chartA, setChartB, loadingChart, loadError, openingSaved, openSelector } = s
  return (
    <>
      {!openingSaved && step === 'b' && chartA && (
          <div className="fade-up" style={{ maxWidth: 500, margin: '0 auto' }}>
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'rgba(201,168,76,0.05)', borderRadius: 'var(--r-md)', border: '1px solid rgba(201,168,76,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-gold)', fontWeight: 600 }}>{t('form.person1Loaded')}</div>
                <div style={{ fontWeight: 600 }}>{chartA.meta.name}</div>
              </div>
              <button onClick={() => setStep('a')} style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', background: 'none', border: '1px solid var(--border)', padding: '0.2rem 0.5rem', borderRadius: 4 }}>{t('form.change')}</button>
            </div>
            <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontFamily: 'var(--font-display)', fontWeight: 600 }}>{t('form.enterPerson2')}</h2>
            <div className="card" style={{ padding: '2rem', position: 'relative' }}>
              {loadingChart && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(2px)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--r-xl)' }}>
                   <div className="spin-loader" style={{ width: 30, height: 30 }} />
                </div>
              )}
              {loadError && (
                <div role="alert" style={{ marginBottom: '1rem', padding: '0.65rem 0.85rem', background: 'rgba(212,120,138,0.1)', border: '1px solid rgba(212,120,138,0.3)', borderRadius: 8, color: 'var(--rose)', fontSize: 'var(--text-sm)' }}>
                  {loadError}
                </div>
              )}
              <div style={{ marginBottom: '1.5rem' }}>
                <button 
                  type="button"
                  onClick={() => openSelector('b')}
                  className="btn btn-secondary w-full"
                  style={{ width: '100%', justifyContent: 'center', gap: '0.5rem', borderStyle: 'dashed' }}
                >
                  {t('form.selectFromCharts')}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', margin: '1rem 0' }}>
                  <div style={{ flex: 1, height: 1, background: 'var(--border-soft)' }} />
                  <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', fontWeight: 600 }}>{t('form.orManual')}</span>
                  <div style={{ flex: 1, height: 1, background: 'var(--border-soft)' }} />
                </div>
              </div>
              <BirthForm onResult={d => { setChartB(d); setStep('done') }} />
            </div>
          </div>
        )}
    </>
  )
}
