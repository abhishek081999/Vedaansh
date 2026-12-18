'use client'
// Region of the Jaimini panel. Reads what it needs from useJaiminiPanel().
import { Rashi } from '@/types/astrology'
import styles from './JaiminiPanel.module.css'
import type { JaiminiPanelState } from './useJaiminiPanel'

/** Argala tab: interventions on the selected sign. */
export function JaiminiArgalaTab({ s }: { s: JaiminiPanelState }) {
  const { chart, t, rashiName, rashiShort, karakas, activeTab, selectedAspectSign, setSelectedAspectSign, isTinyMobile, d1EffectiveArudhas, currentGrahas, currentAsc, getArgalaIntervention, renderInsight } = s
  return (
    <>
      {activeTab === 'argala' && (
                <div className={styles.tabStack}>
                  {renderInsight('argala')}
                  {/* Detailed Argala Intelligence Matrix (Dynamic) */}
                  <div style={{ background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '12px', overflow: 'hidden' }}>
                    <div style={{ 
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '0.6rem 1rem', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-soft)'
                    }}>
                      <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--teal)', textTransform: 'none', letterSpacing: 0 }}>
                        {t('argala.matrix', { sign: rashiName(selectedAspectSign || currentAsc) })}
                      </div>
                      <div style={{ display: 'flex', gap: '0.3rem' }}>
                        {[
                          { id: 'Lg', label: t('argala.lagna'), sign: currentAsc },
                          { id: 'AL', label: 'AL', sign: d1EffectiveArudhas.AL },
                          { id: 'AK', label: 'AK', sign: currentGrahas.find(g => g.id === karakas.AK)?.rashi }
                        ].map(ref => (
                          <button 
                            key={ref.id}
                            onClick={() => setSelectedAspectSign(ref.sign as Rashi)}
                            style={{ 
                              padding: '2px 6px', fontSize: 'var(--text-3xs)', fontWeight: 600, borderRadius: '4px',
                              background: (selectedAspectSign || currentAsc) === ref.sign ? 'var(--teal-faint)' : 'transparent',
                              color: (selectedAspectSign || currentAsc) === ref.sign ? 'var(--teal)' : 'var(--text-muted)',
                              border: `1px solid ${(selectedAspectSign || currentAsc) === ref.sign ? 'var(--teal)' : 'var(--border-soft)'}`,
                              cursor: 'pointer'
                            }}
                          >
                            {ref.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="scrollbar-hide" style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid var(--border-soft)' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-xs)' }}>
                        <thead style={{ background: 'var(--surface-3)', textAlign: 'left' }}>
                          <tr>
                            <th style={{ padding: '0.75rem' }}>{t('argala.house')}</th>
                            <th style={{ padding: '0.75rem' }}>{t('argala.argala')}</th>
                            {!isTinyMobile && <th style={{ padding: '0.75rem' }}>{t('argala.obstruction')}</th>}
                            <th style={{ padding: '0.75rem' }}>{t('argala.status')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getArgalaIntervention(selectedAspectSign || currentAsc).map(s => (
                            <tr key={s.id} style={{ borderTop: '1px solid var(--border-soft)' }}>
                              <td style={{ padding: '0.75rem' }}>
                                <div style={{ fontWeight: 600 }}>{t('argala.houseN', { n: s.id })}</div>
                                <div style={{ fontSize: 'var(--text-3xs)', opacity: 0.6 }}>{t(`argalaTheme.${s.id}`)}</div>
                              </td>
                              <td style={{ padding: '0.75rem' }}>
                                  <div style={{ color: 'var(--teal)', fontWeight: 600 }}>{rashiShort(s.aSign)}</div>
                                <div style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap' }}>
                                  {s.occupants.map(o => (
                                    <span key={o.id} style={{ fontSize: 'var(--text-3xs)', color: o.isBlocked ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                                      {o.id}{chart.grahas.find(p => p.id === o.id)?.isRetro && <span style={{ color: 'var(--dig-retro)', fontSize: 'var(--text-3xs)' }}>ᴿ</span>}<sub style={{ fontSize: '0.5rem' }}>Q{o.quarter}</sub>
                                    </span>
                                  ))}
                                </div>
                              </td>
                              {!isTinyMobile && (
                                <td style={{ padding: '0.75rem' }}>
                                  <div style={{ color: 'var(--combust)', fontWeight: 600 }}>{rashiShort(s.vSign)}</div>
                                  <div style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap' }}>
                                    {s.occupants.flatMap(o => o.blockerIds).filter((v, i, a) => a.indexOf(v) === i).map(bid => (
                                      <span key={bid} style={{ fontSize: 'var(--text-3xs)' }}>{bid}</span>
                                    ))}
                                    {s.occupants.every(o => !o.isBlocked) && <span style={{ fontSize: 'var(--text-3xs)', opacity: 0.4 }}>{t('argala.none')}</span>}
                                  </div>
                                </td>
                              )}
                              <td style={{ padding: '0.75rem' }}>
                                <span style={{ 
                                  padding: '2px 6px', borderRadius: '4px', fontSize: 'var(--text-3xs)', fontWeight: 600,
                                  background: s.isArgalaActive ? 'var(--teal-soft)' : 'var(--surface-3)',
                                  color: s.isArgalaActive ? 'var(--teal)' : 'var(--text-muted)'
                                }}>
                                  {s.isArgalaActive ? t('argala.success') : s.occupants.length > 0 ? t('argala.blocked') : t('argala.empty')}
                                </span>
                              </td>
                            </tr>
                          ))}
                          
                          {/* Special 3rd House Courage Rule */}
                          {(() => {
                            const refSign = selectedAspectSign || currentAsc;
                            const getSignAt = (s: Rashi, offset: number): Rashi => (((s + offset - 2) % 12) + 1) as Rashi;
                            const thirdSign = getSignAt(refSign, 3);
                            const malefics = ['Ma', 'Sa', 'Ra', 'Ke'];
                            const occupants = currentGrahas.filter(g => g.rashi === thirdSign);
                            const occMalefics = occupants.filter(g => malefics.includes(g.id));
                            const isReverseArgala = occMalefics.length >= 3;
                            
                            return (
                              <tr style={{ background: isReverseArgala ? 'rgba(45,212,191,0.05)' : 'transparent', borderTop: '2px solid var(--border-soft)' }}>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                  <div style={{ fontWeight: 600, color: isReverseArgala ? 'var(--teal)' : 'inherit' }}>{t('argala.third')}</div>
                                  <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>{t('argala.courage')}</div>
                                </td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                  <div style={{ fontWeight: 600, color: isReverseArgala ? 'var(--teal)' : 'inherit' }}>{rashiShort(thirdSign)}</div>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                                    {occupants.map(o => (
                                      <span key={o.id} style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: malefics.includes(o.id) ? 'var(--teal)' : 'inherit' }}>{o.id}</span>
                                    ))}
                                  </div>
                                </td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: 'var(--text-3xs)', color: 'var(--text-secondary)', fontStyle: 'normal' }}>{t('argala.unobstructable')}</td>
                                <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                                  {isReverseArgala ? (
                                    <span style={{ color: 'var(--teal)', fontWeight: 600, fontSize: 'var(--text-3xs)', background: 'var(--teal-faint)', padding: '2px 6px', borderRadius: '4px' }}>{t('argala.reverse')}</span>
                                  ) : (
                                    <span style={{ opacity: 0.2 }}>{t('argala.noMalefic')}</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
    </>
  )
}
