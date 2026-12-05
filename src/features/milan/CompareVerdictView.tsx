'use client'
// Region of the compare page. Reads what it needs from useComparePage().
import { sameNadi } from '@/lib/engine/compareCompat'
import { cn } from '@/lib/ui/cn'
import { CompatibilityDoshaPanel, MilanDeepAnalysisPanel, MilanExpandPanel, CoupleNumerologyCard, MilanMarriedLifePanel, MilanMatchMakingPanel, KOOTA_ORDER } from './compareShared'
import type { ComparePageState } from './useComparePage'
import css from './CompareVerdictView.module.css'

/** Verdict and match views. */
export function CompareVerdictView({ s, chartA, chartB, ashtakootScore }: { s: ComparePageState; chartA: NonNullable<ComparePageState['chartA']>; chartB: NonNullable<ComparePageState['chartB']>; ashtakootScore: NonNullable<ComparePageState['ashtakootScore']>; verdict: NonNullable<ComparePageState['verdict']> }) {
  const { t, userPlan, view, roleA, setRoleA, roleB, setRoleB, ganaSchool, setGanaSchool, labels, awareness } = s
  return (
    <div className={css.root}>
      {view === 'verdict' && (
              <>
            <div className={css.grid}>
              <div className={cn('card', css.strengthCard)}>
                <h4 className={cn(css.cardTitle, css.teal)}>{t('verdict.strengthsTitle')}</h4>
                <ul className={css.list}>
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
              <div className={cn('card', css.awarenessCard)}>
                <h4 className={cn(css.cardTitle, css.rose)}>{t('verdict.awarenessTitle')}</h4>
                {awareness.length > 0 ? (
                  <ul className={css.list}>
                    {awareness.map(item => (
                      <li key={item.id}><strong>{item.label}:</strong> {item.text}</li>
                    ))}
                  </ul>
                ) : (
                  <p className={css.empty}>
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
            <div className={cn('card', 'fade-up', css.gunaCard)}>
                <div className={css.gunaHead}>
                  <h3 className={cn('label-caps', css.gunaTitle)}>{t('verdict.gunaTitle')}</h3>
                  <p className={css.gunaPsychology}>
                    {ashtakootScore.layers.psychology}
                  </p>
                </div>
                <div className={css.tableWrap}>
                  <table className={css.table}>
                    <thead>
                      <tr className={css.headRow}>
                        <th className={cn(css.th, css.thKoota)}>{t('verdict.tableKoota')}</th>
                        <th className={css.th}>{t('verdict.tablePerson1')}</th>
                        <th className={css.th}>{t('verdict.tablePerson2')}</th>
                        <th className={cn(css.th, css.thStrength)}>{t('verdict.tableStrength')}</th>
                        <th className={cn(css.th, css.thScore)}>{t('verdict.tableScore')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {KOOTA_ORDER.map((key, i) => {
                        const s = ashtakootScore[key]
                        const fill = s.points === 0 ? css.fill0 : s.points === s.max ? css.fillMax : css.fillMid
                        return (
                        <tr key={key} className={cn(css.row, i % 2 === 0 ? css.even : css.odd)}>
                          <td className={css.tdKoota}>
                            <div className={css.kootaName}>{labels[key]}</div>
                            <div className={css.kootaMeaning}>{s.meaning}</div>
                            {s.notes && s.notes[0] && (
                              <div className={css.kootaNote}>{s.notes[0]}</div>
                            )}
                          </td>
                          <td className={css.td}><span className={css.p1}>{s.p1}</span></td>
                          <td className={css.td}><span className={css.p2}>{s.p2}</span></td>
                          <td className={css.td}>
                             <div className={css.barTrack}>
                                <div
                                  className={cn(css.barFill, fill)}
                                  style={{ width: `${(s.points / s.max) * 100}%` }}
                                />
                             </div>
                          </td>
                          <td className={css.tdScore}>
                            <div className={cn(css.score, s.points === 0 && css.score0)}>
                              {s.points}<span className={css.scoreMax}> / {s.max}</span>
                            </div>
                          </td>
                        </tr>
                      )})}
                    </tbody>
                  </table>
                </div>
              </div>
            <MilanMarriedLifePanel chartA={chartA} chartB={chartB} roleA={roleA} roleB={roleB} />
              </>
            )}

            {view === 'match' && (
              <div className={cn('fade-up', css.matchStack)}>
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
    </div>
  )
}
