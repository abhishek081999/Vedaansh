'use client'
// Region of the Jaimini panel. Reads what it needs from useJaiminiPanel().
import { GrahaId, Rashi } from '@/types/astrology'
import { Sparkles, Flame, Eye } from 'lucide-react'
import { cn } from '@/lib/ui/cn'
import styles from './JaiminiPanel.module.css'
import css from './JaiminiIntelligenceTab.module.css'
import type { JaiminiPanelState } from './useJaiminiPanel'

/** Intelligence tab: trinity, strengths and timing tables. */
export function JaiminiIntelligenceTab({ s }: { s: JaiminiPanelState }) {
  const { t, rashiName, rashiShort, grahaName, dignityLine, grahas, lagnas, jaiminiBala, jaiminiTrinity, activeTab, dashaShort, currentDashaNode, gateways, isMobile, isTinyMobile, renderInsight } = s
  return (
    <>
      {activeTab === 'intelligence' && (
                <div className={cn(styles.tabStack, isMobile && css.mobile, isTinyMobile && css.tiny)}>

                  {/* ── Jaimini Trinity (The Three Pillars) ── */}
                  <div className={styles.trinityGrid}>
                    {[
                      {
                        title: t('intel.brahma'),
                        subtitle: t('intel.creator'),
                        data: jaiminiTrinity?.brahma,
                        Icon: Sparkles,
                        tone: css.brahma,
                        desc: t('intel.events')
                      },
                      {
                        title: t('intel.maheshwara'),
                        subtitle: t('intel.liberator'),
                        data: jaiminiTrinity?.maheshwara,
                        Icon: Flame,
                        tone: css.maheshwara,
                        desc: t('intel.karmic')
                      },
                      {
                        title: t('intel.rudra'),
                        subtitle: t('intel.destroyer'),
                        data: jaiminiTrinity?.rudra,
                        Icon: Eye,
                        tone: css.rudra,
                        desc: t('intel.crisis')
                      }
                    ].map((pillar) => {
                      const planetId = pillar.data?.id as GrahaId | null | undefined
                      const planetName = planetId ? grahaName(planetId) : null
                      return (
                      <div key={pillar.title} className={cn(styles.trinityCard, css.pillarTop, pillar.tone)}>
                        <div className={styles.trinityBody}>
                          <div className={css.pillarRow}>
                            <div className={cn(styles.trinityIcon, css.pillarColor)}>
                              <pillar.Icon size={16} strokeWidth={2.25} />
                            </div>
                            <div className={styles.trinityMeta}>
                              <div className={cn(styles.trinitySubtitle, css.pillarColor)}>{pillar.subtitle}</div>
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
                          <span className={cn(styles.trinityIdVal, css.pillarColor)}>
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
                  <div className={css.split}>

                    {/* Special Lagnas Card */}
                    <div className={cn('card-glass', css.card)}>
                      <h3 className={css.cardTitle}>
                        {t('intel.specialLagnas')}
                      </h3>
                      <div className={css.lagnas}>
                        {([
                          { key: 'HL', label: t('intel.hora'), tone: css.cTeal, lon: lagnas.horaLagna },
                          { key: 'GL', label: t('intel.ghatika'), tone: css.cGold, lon: lagnas.ghatiLagna },
                          { key: 'VL', label: t('intel.varnada'), tone: css.cIndigo, lon: lagnas.varnadaLagna },
                        ] as const).map((sl) => {
                          const ok = Number.isFinite(sl.lon)
                          const rashi = ok ? ((Math.floor(sl.lon / 30) % 12) + 1) as Rashi : null
                          const deg = ok ? Math.floor(sl.lon % 30) : null
                          return (
                            <div key={sl.key} className={css.lagna}>
                              <div className={cn(css.lagnaLabel, sl.tone)}>{sl.label}</div>
                              <div className={css.lagnaRow}>
                                <span className={css.lagnaSign}>{rashi ? rashiShort(rashi) : '—'}</span>
                                <span className={css.lagnaDeg}>{deg != null ? `${deg}°` : t('intel.na')}</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Gateway Signs Card */}
                    <div className={cn('card-glass', css.card)}>
                      <h3 className={css.cardTitle}>
                        {t('intel.gateways')}
                      </h3>
                      {gateways ? (
                        <div className={css.gates}>
                          <div className={css.gateRow}>
                            <div className={cn(css.gate, css.dwara)}>
                              <div className={cn(css.gateLabel, css.cTeal)}>{t('intel.dwara')}</div>
                              <div className={css.gateSign}>{rashiShort(gateways.dwara)}</div>
                              <div className={css.gateName}>{rashiName(gateways.dwara)}</div>
                            </div>
                            <div className={cn(css.gate, css.bahya)}>
                              <div className={cn(css.gateLabel, css.cCombust)}>{t('intel.bahya')}</div>
                              <div className={css.gateSign}>{rashiShort(gateways.bahya)}</div>
                              <div className={css.gateName}>{rashiName(gateways.bahya)}</div>
                            </div>
                          </div>
                          {currentDashaNode && (
                            <div className={css.gateNote}>
                              {t('intel.activePeriod', { name: dashaShort, label: currentDashaNode.label || currentDashaNode.lord })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className={css.noDasha}>{t('intel.noDasha')}</div>
                      )}
                    </div>
                  </div>

                  {/* ── Planetary Strength Breakdown ── */}
                  <div className={cn('card-glass', css.card)}>
                    <div className={css.balaHead}>
                      <h3 className={css.balaTitle}>
                        {t('intel.balaTitle')}
                      </h3>
                      <div className={css.units}>{t('intel.units')}</div>
                    </div>

                    <div className={cn('scrollbar-hide', css.scroll)}>
                      <table className={css.table}>
                        <thead className={css.head}>
                          <tr>
                            <th className={cn(css.th, css.thFirst)}>{t('intel.planetCol')}</th>
                            <th className={css.th}>{t('intel.dignityCol')}</th>
                            <th className={css.th}>{t('intel.karakaCol')}</th>
                            <th className={css.th}>{t('intel.kartariCol')}</th>
                            <th className={css.th}>{t('intel.kendraCol')}</th>
                            <th className={cn(css.th, css.right, css.thLast)}>{t('intel.totalCol')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {grahas.map((g) => {
                            const bala = (jaiminiBala?.planets as any)?.[g.id];
                            if (!bala) return null;
                            return (
                              <tr key={g.id} className={css.row}>
                                <td className={css.td}>
                                  <div className={css.planet}>
                                    <span className={cn(css.bold, css.cPrimary)}>{g.id}</span>
                                    {!isTinyMobile && <span className={css.planetName}>{grahaName(g.id as GrahaId)}</span>}
                                  </div>
                                </td>
                                <td className={css.td}>
                                  <div className={cn(css.bold, css.cGold)}>{bala.placementBala}</div>
                                  <div className={css.sub}>{t('intel.inSign', { detail: dignityLine(String(bala.placementDetails ?? '')), sign: rashiShort(g.rashi) })}</div>
                                </td>
                                <td className={css.td}>
                                  <div className={cn(css.bold, css.cTeal)}>{bala.karakaBala}</div>
                                  <div className={css.sub}>{bala.karakaRole === 'None' ? t('intel.none') : bala.karakaRole}</div>
                                </td>
                                <td className={css.td}>
                                  <div className={cn(css.bold, bala.kartariBala > 0 ? css.cAccent : css.cMuted)}>
                                    {bala.kartariBala > 0 ? `+${bala.kartariBala}` : '0'}
                                  </div>
                                  <div className={css.sub}>{bala.kartariBala > 0 ? t('intel.active') : t('intel.noHems')}</div>
                                </td>
                                <td className={css.td}>
                                  <div className={css.bold}>+{bala.kendraBala ?? 0}</div>
                                  <div className={css.sub}>{t('intel.fromAk')}</div>
                                </td>
                                <td className={cn(css.td, css.right)}>
                                  <div className={css.total}>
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
                  <div className={cn(css.split, css.splitWide)}>

                    {/* Rashi Bala */}
                    <div className={cn('card-glass', css.bigCard)}>
                      <h3 className={css.bigTitle}>
                        {t('intel.rashiBala')}
                      </h3>
                      <div className={cn('scrollbar-hide', css.scroll, css.scrollWide)}>
                        <table className={cn(css.table, css.tableSmall)}>
                          <thead className={cn(css.head, css.headLight)}>
                            <tr>
                              <th className={css.thR}>{t('intel.rashiCol')}</th>
                              <th className={css.thR}>{t('intel.typeCol')}</th>
                              <th className={css.thR}>{t('intel.karakasCol')}</th>
                              <th className={css.thR}>{t('intel.aspectsCol')}</th>
                              <th className={css.thR} title={t('intel.fourthTitle')}>{t('intel.fourthCol')}</th>
                              <th className={css.thR} title={t('intel.lordTitle')}>{t('intel.lordCol')}</th>
                              <th className={cn(css.thR, css.right)}>{t('intel.totalCol')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[1,2,3,4,5,6,7,8,9,10,11,12].map((r) => {
                              const bala = (jaiminiBala?.rashis as any)?.[r];
                              if (!bala) return null;
                              return (
                                <tr key={r} className={css.row}>
                                  <td className={cn(css.tdR, css.bold)}>{rashiShort(r as Rashi)}</td>
                                  <td className={cn(css.tdR, css.dim)}>{bala.typeBala}</td>
                                  <td className={cn(css.tdR, css.bold, css.cTeal)}>+{bala.karakaBala}</td>
                                  <td className={cn(css.tdR, css.bold, css.cGold)}>+{bala.aspectBala}</td>
                                  <td className={cn(css.tdR, css.bold)}>+{bala.chaturthaBala ?? 0}</td>
                                  <td className={cn(css.tdR, css.bold)}>+{bala.lordBala ?? 0}</td>
                                  <td className={cn(css.tdR, css.right, css.bold, css.cPrimary)}>{bala.total}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* House Strength */}
                    <div className={cn('card-glass', css.bigCard)}>
                      <h3 className={css.bigTitle}>
                        {t('intel.houseClass')}
                      </h3>
                      <div className={css.classes}>
                        {[
                          { label: t('intel.kendra'), houses: '1, 4, 7, 10', val: 60, tone: css.cGold },
                          { label: t('intel.panaphara'), houses: '2, 5, 8, 11', val: 30, tone: css.cTeal },
                          { label: t('intel.apoklima'), houses: '3, 6, 9, 12', val: 15, tone: css.cMuted }
                        ].map((h, idx) => (
                          <div key={idx} className={css.houseClass}>
                            <div>
                              <div className={cn(css.className, h.tone)}>{h.label}</div>
                              <div className={css.classHouses}>{t('intel.houses', { list: h.houses })}</div>
                            </div>
                            <div className={cn(css.classVal, h.tone)}>{h.val}</div>
                          </div>
                        ))}
                      </div>

                      <div className={css.tip}>
                        <div className={css.tipTitle}>{t('intel.tipTitle')}</div>
                        <div className={css.tipText}>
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
