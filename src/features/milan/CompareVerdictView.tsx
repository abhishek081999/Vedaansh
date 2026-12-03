'use client'
// Region of the compare page. Reads what it needs from useComparePage().
import { sameNadi } from '@/lib/engine/compareCompat'
import { CompatibilityDoshaPanel, MilanDeepAnalysisPanel, MilanExpandPanel, CoupleNumerologyCard, MilanMarriedLifePanel, MilanMatchMakingPanel, KOOTA_ORDER } from './compareShared'
import type { ComparePageState } from './useComparePage'

/** Verdict and match views. */
export function CompareVerdictView({ s, chartA, chartB, ashtakootScore }: { s: ComparePageState; chartA: NonNullable<ComparePageState['chartA']>; chartB: NonNullable<ComparePageState['chartB']>; ashtakootScore: NonNullable<ComparePageState['ashtakootScore']>; verdict: NonNullable<ComparePageState['verdict']> }) {
  const { t, userPlan, view, roleA, setRoleA, roleB, setRoleB, ganaSchool, setGanaSchool, labels, awareness } = s
  return (
    <>
      {view === 'verdict' && (
              <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.25rem' }}>
              <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--teal)' }}>
                <h4 style={{ margin: '0 0 0.75rem 0', color: 'var(--teal)' }}>{t('verdict.strengthsTitle')}</h4>
                <ul style={{ margin: 0, padding: '0 0 0 1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {ashtakootScore.nadi.points > 0 && !sameNadi(ashtakootScore) && (
                    <li><strong>{t('verdict.strengthNadi')}:</strong> {t('verdict.strengthNadiBody')}</li>
                  )}
                  {ashtakootScore.maitri.points >= 3 && <li><strong>{t('verdict.strengthMaitri')}:</strong> {ashtakootScore.maitri.insight}</li>}
                  {ashtakootScore.gana.points >= 5 && <li><strong>{t('verdict.strengthGana')}:</strong> {ashtakootScore.gana.insight}</li>}
                  {ashtakootScore.yoni.points >= 3 && <li><strong>{t('verdict.strengthYoni')}:</strong> {ashtakootScore.yoni.insight}</li>}
                  {ashtakootScore.eligibility.band === 'ideal' && (
                    <li><strong>{t('verdict.strengthEligibility')}:</strong> {t('verdict.strengthEligibilityBody')}</li>
                  )}
                  {ashtakootScore.bhakoot.points === 7 && ashtakootScore.bhakoot.notes?.some(n => n.includes('cancelled') || n.includes('निरस्त')) && (
                    <li><strong>{t('verdict.strengthBhakoot')}:</strong> {t('verdict.strengthBhakootBody')}</li>
                  )}
                </ul>
              </div>
              <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--rose)' }}>
                <h4 style={{ margin: '0 0 0.75rem 0', color: 'var(--rose)' }}>{t('verdict.awarenessTitle')}</h4>
                {awareness.length > 0 ? (
                  <ul style={{ margin: 0, padding: '0 0 0 1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {awareness.map(item => (
                      <li key={item.id}><strong>{item.label}:</strong> {item.text}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {t('verdict.awarenessEmpty')}
                  </p>
                )}
              </div>
            </div>
            <MilanExpandPanel
              chartA={chartA}
              chartB={chartB}
              ashtakoot={ashtakootScore}
              roleA={roleA}
              roleB={roleB}
              ganaSchool={ganaSchool}
              onRoleChange={(a, b) => { setRoleA(a); setRoleB(b) }}
              onGanaSchoolChange={setGanaSchool}
              userPlan={userPlan}
              part="manglik"
            />
            <div className="card fade-up" style={{ padding: '0', overflow: 'hidden' }}>
                <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                  <h3 className="label-caps" style={{ margin: 0, fontSize: '0.75rem' }}>{t('verdict.gunaTitle')}</h3>
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {ashtakootScore.layers.psychology}
                  </p>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '1rem', fontSize: '0.7rem', color: 'var(--text-muted)', width: '28%' }}>{t('verdict.tableKoota')}</th>
                        <th style={{ padding: '1rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('verdict.tablePerson1')}</th>
                        <th style={{ padding: '1rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t('verdict.tablePerson2')}</th>
                        <th style={{ padding: '1rem', fontSize: '0.7rem', color: 'var(--text-muted)', width: '18%' }}>{t('verdict.tableStrength')}</th>
                        <th style={{ padding: '1rem', fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'right' }}>{t('verdict.tableScore')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {KOOTA_ORDER.map((key, i) => {
                        const s = ashtakootScore[key]
                        return (
                        <tr key={key} style={{ borderBottom: '1px solid var(--border-soft)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                          <td style={{ padding: '1.25rem 1rem' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{labels[key]}</div>
                            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 2 }}>{s.meaning}</div>
                            {s.notes && s.notes[0] && (
                              <div style={{ fontSize: '0.62rem', color: 'var(--text-gold)', marginTop: 4, lineHeight: 1.35 }}>{s.notes[0]}</div>
                            )}
                          </td>
                          <td style={{ padding: '1rem' }}><span style={{ color: 'var(--text-gold)', fontWeight: 600, fontSize: '0.9rem' }}>{s.p1}</span></td>
                          <td style={{ padding: '1rem' }}><span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.9rem' }}>{s.p2}</span></td>
                          <td style={{ padding: '1rem' }}>
                             <div style={{ height: 6, background: 'var(--surface-3)', borderRadius: 3, overflow: 'hidden', width: '100%' }}>
                                <div style={{ height: '100%', width: `${(s.points / s.max) * 100}%`, background: s.points === 0 ? 'var(--rose)' : s.points === s.max ? 'var(--teal)' : 'var(--text-gold)', borderRadius: 3 }} />
                             </div>
                          </td>
                          <td style={{ padding: '1rem', textAlign: 'right' }}>
                            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: s.points === 0 ? 'var(--rose)' : 'var(--text-primary)' }}>
                              {s.points}<span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}> / {s.max}</span>
                            </div>
                          </td>
                        </tr>
                      )})}
                    </tbody>
                  </table>
                </div>
              </div>
            <MilanMarriedLifePanel chartA={chartA} chartB={chartB} roleA={roleA} roleB={roleB} userPlan={userPlan} pairOnly />
              </>
            )}

            {view === 'match' && (
              <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <MilanMatchMakingPanel chartA={chartA} chartB={chartB} roleA={roleA} roleB={roleB} />
                <MilanExpandPanel
                  chartA={chartA}
                  chartB={chartB}
                  ashtakoot={ashtakootScore}
                  roleA={roleA}
                  roleB={roleB}
                  ganaSchool={ganaSchool}
                  onRoleChange={(a, b) => { setRoleA(a); setRoleB(b) }}
                  onGanaSchoolChange={setGanaSchool}
                  userPlan={userPlan}
                  part="match"
                />
                <CompatibilityDoshaPanel chartA={chartA} chartB={chartB} />
                <MilanDeepAnalysisPanel chartA={chartA} chartB={chartB} ashtakoot={ashtakootScore} />
                <CoupleNumerologyCard
                  title={t('numerology.title')}
                  a={{ birthDate: chartA.meta.birthDate, name: chartA.meta.name, label: chartA.meta.name?.trim() || t('charts.person1Fallback') }}
                  b={{ birthDate: chartB.meta.birthDate, name: chartB.meta.name, label: chartB.meta.name?.trim() || t('charts.person2Fallback') }}
                />
              </div>
            )}
    </>
  )
}
