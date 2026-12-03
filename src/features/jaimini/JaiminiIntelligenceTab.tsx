'use client'
// Region of the Jaimini panel. Reads what it needs from useJaiminiPanel().
import { GrahaId, Rashi } from '@/types/astrology'
import { Sparkles, Flame, Eye } from 'lucide-react'
import styles from './JaiminiPanel.module.css'
import type { JaiminiPanelState } from './useJaiminiPanel'

/** Intelligence tab: trinity, strengths and timing tables. */
export function JaiminiIntelligenceTab({ s }: { s: JaiminiPanelState }) {
  const { t, rashiName, rashiShort, grahaName, dignityLine, grahas, lagnas, jaiminiBala, jaiminiTrinity, activeTab, dashaShort, currentDashaNode, gateways, isMobile, isTinyMobile, renderInsight } = s
  return (
    <>
      {activeTab === 'intelligence' && (
                <div className={styles.tabStack}>
                  
                  {/* ── Jaimini Trinity (The Three Pillars) ── */}
                  <div className={styles.trinityGrid}>
                    {[
                      { 
                        title: t('intel.brahma'), 
                        subtitle: t('intel.creator'), 
                        data: jaiminiTrinity?.brahma, 
                        Icon: Sparkles, 
                        color: 'var(--gold)',
                        desc: t('intel.events')
                      },
                      { 
                        title: t('intel.maheshwara'), 
                        subtitle: t('intel.liberator'), 
                        data: jaiminiTrinity?.maheshwara, 
                        Icon: Flame, 
                        color: '#818cf8',
                        desc: t('intel.karmic')
                      },
                      { 
                        title: t('intel.rudra'), 
                        subtitle: t('intel.destroyer'), 
                        data: jaiminiTrinity?.rudra, 
                        Icon: Eye, 
                        color: 'var(--combust)',
                        desc: t('intel.crisis')
                      }
                    ].map((pillar) => {
                      const planetId = pillar.data?.id as GrahaId | null | undefined
                      const planetName = planetId ? grahaName(planetId) : null
                      return (
                      <div key={pillar.title} className={styles.trinityCard} style={{ borderTop: `3px solid ${pillar.color}` }}>
                        <div className={styles.trinityBody}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                            <div className={styles.trinityIcon} style={{ color: pillar.color }}>
                              <pillar.Icon size={16} strokeWidth={2.25} />
                            </div>
                            <div className={styles.trinityMeta}>
                              <div className={styles.trinitySubtitle} style={{ color: pillar.color }}>{pillar.subtitle}</div>
                              <div className={styles.trinityTitle}>{pillar.title}</div>
                              <div className={styles.trinityDesc}>{pillar.desc}</div>
                            </div>
                          </div>
                          {pillar.data?.reason && (
                            <p className={styles.trinityReason}>{pillar.data.reason}</p>
                          )}
                        </div>
                        <div className={styles.trinityId}>
                          <span className={styles.trinityIdLabel}>{t('intel.planet')}</span>
                          <span className={styles.trinityIdVal} style={{ color: pillar.color }}>
                            {planetId || '?'}
                          </span>
                          {planetName && (
                            <span className={styles.trinityIdName}>{planetName}</span>
                          )}
                        </div>
                      </div>
                      )
                    })}
                  </div>

                  {/* ── Jaimini Special Lagnas & Gateways ── */}
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.2fr 0.8fr', gap: '0.75rem' }}>
                    
                    {/* Special Lagnas Card */}
                    <div className="card-glass" style={{ padding: isTinyMobile ? '0.5rem' : '0.75rem 1rem', background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '14px' }}>
                      <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>
                        {t('intel.specialLagnas')}
                      </h3>
                      <div style={{ display: 'grid', gridTemplateColumns: isTinyMobile ? '1fr' : 'repeat(3, 1fr)', gap: '0.5rem' }}>
                        {([
                          { key: 'HL', label: t('intel.hora'), color: 'var(--teal)', lon: lagnas.horaLagna },
                          { key: 'GL', label: t('intel.ghatika'), color: 'var(--gold)', lon: lagnas.ghatiLagna },
                          { key: 'VL', label: t('intel.varnada'), color: '#818cf8', lon: lagnas.varnadaLagna },
                        ] as const).map((sl) => {
                          const ok = Number.isFinite(sl.lon)
                          const rashi = ok ? ((Math.floor(sl.lon / 30) % 12) + 1) as Rashi : null
                          const deg = ok ? Math.floor(sl.lon % 30) : null
                          return (
                            <div key={sl.key} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: 'var(--surface-2)', border: '1px solid var(--border-soft)' }}>
                              <div style={{ fontSize: '0.55rem', fontWeight: 600, color: sl.color, marginBottom: '0.2rem' }}>{sl.label}</div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                <span style={{ fontSize: '1rem', fontWeight: 600 }}>{rashi ? rashiShort(rashi) : '—'}</span>
                                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{deg != null ? `${deg}°` : t('intel.na')}</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Gateway Signs Card */}
                    <div className="card-glass" style={{ padding: isTinyMobile ? '0.5rem' : '0.75rem 1rem', background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '14px' }}>
                      <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>
                        {t('intel.gateways')}
                      </h3>
                      {gateways ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <div style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '8px', background: 'rgba(52, 211, 153, 0.04)', border: '1px solid rgba(52, 211, 153, 0.15)' }}>
                              <div style={{ fontSize: '0.55rem', fontWeight: 600, color: 'var(--teal)', marginBottom: '0.1rem' }}>{t('intel.dwara')}</div>
                              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{rashiShort(gateways.dwara)}</div>
                              <div style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>{rashiName(gateways.dwara)}</div>
                            </div>
                            <div style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '8px', background: 'rgba(244, 63, 94, 0.04)', border: '1px solid rgba(244, 63, 94, 0.15)' }}>
                              <div style={{ fontSize: '0.55rem', fontWeight: 600, color: 'var(--combust)', marginBottom: '0.1rem' }}>{t('intel.bahya')}</div>
                              <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{rashiShort(gateways.bahya)}</div>
                              <div style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>{rashiName(gateways.bahya)}</div>
                            </div>
                          </div>
                          {currentDashaNode && (
                            <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>
                              {t('intel.activePeriod', { name: dashaShort, label: currentDashaNode.label || currentDashaNode.lord })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div style={{ padding: '0.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.65rem' }}>{t('intel.noDasha')}</div>
                      )}
                    </div>
                  </div>

                  {/* ── Planetary Strength Breakdown ── */}
                  <div className="card-glass" style={{ padding: isTinyMobile ? '0.5rem' : '0.75rem 1rem', background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <h3 style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)', textTransform: 'none', letterSpacing: 0 }}>
                        {t('intel.balaTitle')}
                      </h3>
                      <div style={{ fontSize: '0.6rem', fontWeight: 600, color: 'var(--text-muted)' }}>{t('intel.units')}</div>
                    </div>

                    <div className="scrollbar-hide" style={{ overflowX: 'auto', margin: isTinyMobile ? '0 -0.5rem' : '0', padding: isTinyMobile ? '0 0.5rem' : '0' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: isTinyMobile ? '0.65rem' : '0.75rem' }}>
                        <thead style={{ background: 'var(--surface-3)', textAlign: 'left' }}>
                          <tr>
                            <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem', borderRadius: '8px 0 0 8px' }}>{t('intel.planetCol')}</th>
                            <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem' }}>{t('intel.dignityCol')}</th>
                            <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem' }}>{t('intel.karakaCol')}</th>
                            <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem' }}>{t('intel.kartariCol')}</th>
                            <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem' }}>{t('intel.kendraCol')}</th>
                            <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem', textAlign: 'right', borderRadius: '0 8px 8px 0' }}>{t('intel.totalCol')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {grahas.map((g) => {
                            const bala = (jaiminiBala?.planets as any)?.[g.id];
                            if (!bala) return null;
                            return (
                              <tr key={g.id} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                                <td style={{ padding: isTinyMobile ? '0.75rem 0.4rem' : '1rem 0.75rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{g.id}</span>
                                    {!isTinyMobile && <span style={{ fontSize: '0.6rem', opacity: 0.6 }}>{grahaName(g.id as GrahaId)}</span>}
                                  </div>
                                </td>
                                <td style={{ padding: isTinyMobile ? '0.75rem 0.4rem' : '1rem 0.75rem' }}>
                                  <div style={{ fontWeight: 600, color: 'var(--gold)' }}>{bala.placementBala}</div>
                                  <div style={{ fontSize: '0.55rem', opacity: 0.7 }}>{t('intel.inSign', { detail: dignityLine(String(bala.placementDetails ?? '')), sign: rashiShort(g.rashi) })}</div>
                                </td>
                                <td style={{ padding: isTinyMobile ? '0.75rem 0.4rem' : '1rem 0.75rem' }}>
                                  <div style={{ fontWeight: 600, color: 'var(--teal)' }}>{bala.karakaBala}</div>
                                  <div style={{ fontSize: '0.55rem', opacity: 0.7 }}>{bala.karakaRole === 'None' ? t('intel.none') : bala.karakaRole}</div>
                                </td>
                                <td style={{ padding: isTinyMobile ? '0.75rem 0.4rem' : '1rem 0.75rem' }}>
                                  <div style={{ fontWeight: 600, color: bala.kartariBala > 0 ? 'var(--accent)' : 'var(--text-muted)' }}>
                                    {bala.kartariBala > 0 ? `+${bala.kartariBala}` : '0'}
                                  </div>
                                  <div style={{ fontSize: '0.55rem', opacity: 0.7 }}>{bala.kartariBala > 0 ? t('intel.active') : t('intel.noHems')}</div>
                                </td>
                                <td style={{ padding: isTinyMobile ? '0.75rem 0.4rem' : '1rem 0.75rem' }}>
                                  <div style={{ fontWeight: 600 }}>+{bala.kendraBala ?? 0}</div>
                                  <div style={{ fontSize: '0.55rem', opacity: 0.7 }}>{t('intel.fromAk')}</div>
                                </td>
                                <td style={{ padding: isTinyMobile ? '0.75rem 0.4rem' : '1rem 0.75rem', textAlign: 'right' }}>
                                  <div style={{ 
                                    display: 'inline-block', padding: isTinyMobile ? '3px 6px' : '4px 10px', borderRadius: '6px', 
                                    background: 'var(--surface-3)', fontWeight: 600, color: 'var(--text-primary)',
                                    border: '1px solid var(--border-soft)', fontSize: isTinyMobile ? '0.75rem' : '0.85rem'
                                  }}>
                                    {bala.total}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* ── Sign & House Strength ── */}
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.1fr 0.9fr', gap: '1.25rem' }}>
                    
                    {/* Rashi Bala */}
                    <div className="card-glass" style={{ padding: isTinyMobile ? '0.75rem' : '1.25rem', background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '16px' }}>
                      <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', textTransform: 'none', letterSpacing: 0 }}>
                        {t('intel.rashiBala')}
                      </h3>
                      <div className="scrollbar-hide" style={{ overflowX: 'auto', margin: isTinyMobile ? '0 -0.75rem' : '0', padding: isTinyMobile ? '0 0.75rem' : '0' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: isTinyMobile ? '0.65rem' : '0.7rem' }}>
                          <thead style={{ background: 'var(--surface-2)', textAlign: 'left' }}>
                            <tr>
                              <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.6rem' }}>{t('intel.rashiCol')}</th>
                              <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.6rem' }}>{t('intel.typeCol')}</th>
                              <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.6rem' }}>{t('intel.karakasCol')}</th>
                              <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.6rem' }}>{t('intel.aspectsCol')}</th>
                              <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.6rem' }} title={t('intel.fourthTitle')}>{t('intel.fourthCol')}</th>
                              <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.6rem' }} title={t('intel.lordTitle')}>{t('intel.lordCol')}</th>
                              <th style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.6rem', textAlign: 'right' }}>{t('intel.totalCol')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[1,2,3,4,5,6,7,8,9,10,11,12].map((r) => {
                              const bala = (jaiminiBala?.rashis as any)?.[r];
                              if (!bala) return null;
                              return (
                                <tr key={r} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                                  <td style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem 0.6rem', fontWeight: 600 }}>{rashiShort(r as Rashi)}</td>
                                  <td style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem 0.6rem', opacity: 0.8 }}>{bala.typeBala}</td>
                                  <td style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem 0.6rem', color: 'var(--teal)', fontWeight: 600 }}>+{bala.karakaBala}</td>
                                  <td style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem 0.6rem', color: 'var(--gold)', fontWeight: 600 }}>+{bala.aspectBala}</td>
                                  <td style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem 0.6rem', fontWeight: 600 }}>+{bala.chaturthaBala ?? 0}</td>
                                  <td style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem 0.6rem', fontWeight: 600 }}>+{bala.lordBala ?? 0}</td>
                                  <td style={{ padding: isTinyMobile ? '0.5rem 0.4rem' : '0.75rem 0.6rem', textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>{bala.total}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* House Strength */}
                    <div className="card-glass" style={{ padding: isTinyMobile ? '0.75rem' : '1.25rem', background: 'var(--surface-1)', border: '1px solid var(--border-soft)', borderRadius: '16px' }}>
                      <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', textTransform: 'none', letterSpacing: 0 }}>
                        {t('intel.houseClass')}
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {[
                          { label: t('intel.kendra'), houses: '1, 4, 7, 10', val: 60, color: 'var(--gold)' },
                          { label: t('intel.panaphara'), houses: '2, 5, 8, 11', val: 30, color: 'var(--teal)' },
                          { label: t('intel.apoklima'), houses: '3, 6, 9, 12', val: 15, color: 'var(--text-muted)' }
                        ].map((h, idx) => (
                          <div key={idx} style={{ 
                            padding: isTinyMobile ? '0.75rem' : '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.02)', 
                            border: '1px solid var(--border-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                          }}>
                            <div>
                              <div style={{ fontSize: isTinyMobile ? '0.75rem' : '0.8rem', fontWeight: 600, color: h.color }}>{h.label}</div>
                              <div style={{ fontSize: isTinyMobile ? '0.55rem' : '0.6rem', opacity: 0.6 }}>{t('intel.houses', { list: h.houses })}</div>
                            </div>
                            <div style={{ fontSize: isTinyMobile ? '1rem' : '1.25rem', fontWeight: 600, color: h.color }}>{h.val}</div>
                          </div>
                        ))}
                      </div>
                      
                      <div style={{ 
                        marginTop: '1.5rem', padding: '1rem', borderRadius: '12px', 
                        background: 'rgba(201,168,76,0.05)', border: '1px dashed var(--gold-soft)'
                      }}>
                        <div style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--gold)', textTransform: 'none', marginBottom: '0.4rem' }}>{t('intel.tipTitle')}</div>
                        <div style={{ fontSize: '0.7rem', lineHeight: 1.6, color: 'var(--text-secondary)', fontStyle: 'normal' }}>
                          {t('intel.tip')}
                        </div>
                      </div>
                    </div>

                  </div>
                  {renderInsight('trinity')}
                </div>
              )}
    </>
  )
}
