'use client'
// Region of the compare page. Reads what it needs from useComparePage().
import { RelationshipMarriagePanel } from './compareShared'
import type { ComparePageState } from './useComparePage'

/** People view: the two birth profiles. */
export function ComparePeopleView({ s, chartA, chartB }: { s: ComparePageState; chartA: NonNullable<ComparePageState['chartA']>; chartB: NonNullable<ComparePageState['chartB']>; ashtakootScore: NonNullable<ComparePageState['ashtakootScore']>; verdict: NonNullable<ComparePageState['verdict']> }) {
  const { t, userPlan, view, person, setPerson } = s
  return (
    <>
      {view === 'people' && (
              <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {(['a', 'b'] as const).map(id => {
                    const chart = id === 'a' ? chartA : chartB
                    const label = chart.meta?.name?.trim() || (id === 'a' ? t('charts.person1Fallback') : t('charts.person2Fallback'))
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPerson(id)}
                        style={{
                          padding: '0.45rem 0.9rem',
                          borderRadius: 'var(--r-sm)',
                          border: `1px solid ${person === id ? 'var(--text-gold)' : 'var(--border)'}`,
                          background: person === id ? 'var(--surface-3)' : 'var(--surface-1)',
                          color: person === id ? 'var(--text-gold)' : 'var(--text-muted)',
                          fontWeight: person === id ? 700 : 500,
                          cursor: 'pointer',
                        }}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
                <RelationshipMarriagePanel
                  key={person}
                  chart={person === 'a' ? chartA : chartB}
                  userPlan={userPlan}
                  embedded
                />
              </div>
            )}
    </>
  )
}
