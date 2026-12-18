'use client'
// Region of the Jaimini panel. Reads what it needs from useJaiminiPanel().
import { Rashi, ArudhaData } from '@/types/astrology'
import { FIXED_HOUSE_SIGNIFICATORS } from '@/lib/engine/karakas'
import { FamilyKarakaCard, KarakamshaCard } from '@/features/jaimini/JaiminiReadings'
import { grahaChartFill } from '@/lib/engine/grahaDisplayColors'
import styles from './JaiminiPanel.module.css'
import { ARUDHA_LABELS, SectionCard, ArudhaToggle } from './jaiminiShared'
import type { JaiminiPanelState } from './useJaiminiPanel'

/** Karakamsha, yogas, family, lagnas, houses, transits and arudhas tabs. */
export function JaiminiCoreTabs({ s }: { s: JaiminiPanelState }) {
  const { chart, t, hi, rashiShort, karakas, activeTab, showArudhaOverlay, setShowArudhaOverlay, arudhaBphsMode, setArudhaBphsMode, isTinyMobile, d1EffectiveArudhas, d9EffectiveArudhas, jaiminiYogas, renderInsight } = s
  return (
    <>
      {activeTab === 'karakamsha' && (
                <div className={styles.tabStack}>
                  <KarakamshaCard chart={chart} karakas={karakas} arudhaLagna={d1EffectiveArudhas.AL} />
                  {renderInsight('nakshatra')}
                </div>
              )}

              {activeTab === 'yogas' && (
                <div className={styles.tabStack}>
                  {jaiminiYogas.length > 0 ? (
                    <SectionCard title={t('yogas.title')}>
                      <table className={styles.dataTable}>
                        <tbody>
                          {jaiminiYogas.map((yoga) => (
                            <tr key={yoga.id}>
                              <td>
                                <div style={{ fontWeight: 600, color: 'var(--text-gold)' }}>{yoga.name}</div>
                                <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{yoga.desc}</div>
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--gold)', fontSize: 'var(--text-2xs)', verticalAlign: 'top' }}>{t(`yogas.strength.${yoga.strength}`)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </SectionCard>
                  ) : (
                    <SectionCard title={t('yogas.title')}>
                      <p style={{ margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                        {t('yogas.empty')}
                      </p>
                    </SectionCard>
                  )}
                  <SectionCard title={t('yogas.fixedTitle')} scrollY>
                    <table className={styles.dataTable}>
                      <thead>
                        <tr>
                          <th>{t('yogas.house')}</th>
                          <th style={{ textAlign: 'right' }}>{t('yogas.significator')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(FIXED_HOUSE_SIGNIFICATORS).map(([house, data]) => (
                          <tr key={house}>
                            <td style={{ fontWeight: 600 }}>
                              {t('yogas.nthHouse', { n: hi ? house : `${house}${house === '1' ? 'st' : house === '2' ? 'nd' : house === '3' ? 'rd' : 'th'}` })}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', fontWeight: 600 }}>{t(`fixed.${data.planet}`)}</span>
                                <span
                                  className={styles.planetBadge}
                                  style={{ color: grahaChartFill(data.planet), borderColor: `${grahaChartFill(data.planet)}33` }}
                                >
                                  {data.planet}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </SectionCard>
                </div>
              )}

              {activeTab === 'family' && (
                <div className={styles.tabStack}>
                  <FamilyKarakaCard chart={chart} />
                </div>
              )}

              {activeTab === 'lagnas' && (
                <div className={styles.tabStack}>
                  {renderInsight('lagnas')}
                </div>
              )}

              {activeTab === 'houses' && (
                <div className={styles.tabStack}>
                  {renderInsight('houses')}
                </div>
              )}

              {activeTab === 'transits' && (
                <div className={styles.tabStack}>
                  {renderInsight('transits')}
                </div>
              )}

              {activeTab === 'arudhas' && (
                <div className={styles.tabStack}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <ArudhaToggle label={t('chart.arudha')} value={showArudhaOverlay} onChange={setShowArudhaOverlay} />
                    <ArudhaToggle
                      label={t('chart.bphsExceptions')}
                      value={arudhaBphsMode}
                      onChange={setArudhaBphsMode}
                      disabled={!showArudhaOverlay}
                    />
                    <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', fontStyle: 'normal' }}>
                      {showArudhaOverlay
                        ? (arudhaBphsMode
                          ? t('arudhaPanel.corrected', { d1: rashiShort(d1EffectiveArudhas.AL), d9: rashiShort(d9EffectiveArudhas.AL) })
                          : t('arudhaPanel.raw', { d1: rashiShort(d1EffectiveArudhas.AL), d9: rashiShort(d9EffectiveArudhas.AL) }))
                        : t('arudhaPanel.hidden')}
                    </span>
                    {showArudhaOverlay && !arudhaBphsMode && (
                      <span style={{ flexBasis: '100%', fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>
                        {t('arudhaPanel.rawNote')}
                      </span>
                    )}
                  </div>

                  {(['D1', 'D9'] as const).map((varga) => {
                    const matrixArudhas = varga === 'D9' ? d9EffectiveArudhas : d1EffectiveArudhas;
                    return (
                      <div key={varga} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <h3 className={styles.sectionTitle}>
                          {t('arudhaPanel.matrix', { varga: varga === 'D1' ? t('chart.d1Rashi') : t('chart.d9Navamsha') })}
                        </h3>
                        <div className={styles.arudhaGrid}>
                          {Object.entries(ARUDHA_LABELS).map(([key, info]) => {
                            const rashi = matrixArudhas[key as keyof ArudhaData];
                            const { Icon } = info;
                            return (
                              <div key={`${varga}-${key}`} className={styles.arudhaCard}>
                                <div className={styles.arudhaIcon}>
                                  <Icon size={14} strokeWidth={2.25} />
                                </div>
                                <div className={styles.arudhaKey}>{key}</div>
                                <div className={styles.arudhaRashi}>
                                  {rashi ? rashiShort(rashi as Rashi) : '—'}
                                </div>
                                {!isTinyMobile && (
                                  <div className={styles.arudhaLabel}>{t(`arudhaCards.${key}.label`)}</div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {renderInsight('arudha')}
                </div>
              )}
    </>
  )
}
