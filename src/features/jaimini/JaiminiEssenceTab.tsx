'use client'
// Region of the Jaimini panel. Reads what it needs from useJaiminiPanel().
import { GrahaId, Rashi, NAKSHATRA_NAMES } from '@/types/astrology'
import { GRAHA_HI, termHi } from '@/i18n/jyotish'
import { KarakaLifeCard, SoulKarakaCard } from '@/features/jaimini/JaiminiReadings'
import { grahaChartFill } from '@/lib/engine/grahaDisplayColors'
import styles from './JaiminiPanel.module.css'
import { calcBhriguBinduLon, calcInduLagna } from '@/lib/engine/astroDetailsDerived'
import { KARAKA_ROLES, SectionCard } from './jaiminiShared'
import type { JaiminiPanelState } from './useJaiminiPanel'

/** Essence tab: karakas and lagna table. */
export function JaiminiEssenceTab({ s }: { s: JaiminiPanelState }) {
  const { chart, t, hi, rashiShort, nakName, lagnas, karakas, activeTab, isMobile, isTinyMobile, d1EffectiveArudhas, currentGrahas, getNavamshaRashi, akGid, karakamshaRashi } = s
  return (
    <>
      {activeTab === 'essence' && (
                <div className={styles.tabStack}>
                  <SectionCard title={t('essence.title')}>
                    <table className={styles.dataTable} style={{ minWidth: isMobile ? 420 : undefined }}>
                      <thead>
                        <tr>
                          <th>{t('essence.body')}</th>
                          {!isTinyMobile && <th>{t('essence.deg')}</th>}
                          <th>{isTinyMobile ? t('essence.nak') : t('essence.nakshatra')}</th>
                          <th style={{ textAlign: 'right' }}>{isTinyMobile ? t('essence.rashiD9Short') : t('essence.rashiD9')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const lagnaDeg = lagnas.ascDegree;
                          const alDeg = ((d1EffectiveArudhas.AL - 1) * 30) + (lagnas.ascDegree % 30);
                          const plDeg = lagnas.pranapada;
                          const moonG = currentGrahas.find(gr => gr.id === 'Mo');
                          const rahuG = currentGrahas.find(gr => gr.id === 'Ra');
                          const ilDeg = Number.isFinite(lagnas.induLagna)
                            ? lagnas.induLagna
                            : (moonG ? calcInduLagna(moonG.totalDegree, moonG.rashi, lagnas.ascRashi) : 0);
                          const bbDeg = Number.isFinite(lagnas.bhriguBindu)
                            ? lagnas.bhriguBindu
                            : (moonG && rahuG ? calcBhriguBinduLon(moonG.totalDegree, rahuG.totalDegree) : 0);

                          const getNakInfo = (totalDeg: number) => {
                            if (!Number.isFinite(totalDeg)) return { name: '—', pada: 1, index: 0 };
                            const idx = Math.floor(totalDeg / (360/27)) % 27;
                            const degInNak = totalDeg % (360/27);
                            const pada = Math.floor(degInNak / (360/27/4)) + 1;
                            return { name: NAKSHATRA_NAMES[idx], pada, index: idx };
                          };

                          const getNavRashi = (totalDeg: number): Rashi => {
                            return (Math.floor((totalDeg % 360) / (30/9)) % 12 + 1) as Rashi;
                          };

                          const lagnaNak = getNakInfo(lagnaDeg);
                          const alNak = getNakInfo(alDeg);
                          const plNak = getNakInfo(plDeg);
                          const ilNak = getNakInfo(ilDeg);
                          const bbNak = getNakInfo(bbDeg);

                          const specialLagnasBelow = [
                            { 
                              id: 'Pranapada Lagna', 
                              degree: plDeg % 30, 
                              rashi: Math.floor(plDeg / 30) + 1 as Rashi, 
                              nakshatraName: plNak.name, 
                              pada: plNak.pada, 
                              nakshatraIndex: plNak.index,
                              isRetro: false,
                              isCombust: false,
                              pushkara: { isPushkara: false } as any
                            },
                            { 
                              id: 'Indu Lagna', 
                              degree: ilDeg % 30, 
                              rashi: Math.floor(ilDeg / 30) + 1 as Rashi, 
                              nakshatraName: ilNak.name, 
                              pada: ilNak.pada, 
                              nakshatraIndex: ilNak.index,
                              isRetro: false,
                              isCombust: false,
                              pushkara: { isPushkara: false } as any
                            },
                            { 
                              id: 'Bhrigu Bindu', 
                              degree: bbDeg % 30, 
                              rashi: Math.floor(bbDeg / 30) + 1 as Rashi, 
                              nakshatraName: bbNak.name, 
                              pada: bbNak.pada, 
                              nakshatraIndex: bbNak.index,
                              isRetro: false,
                              isCombust: false,
                              pushkara: { isPushkara: false } as any
                            },
                          ];

                          const displayBodies = [
                            { 
                              id: 'Lg', 
                              degree: lagnaDeg % 30, 
                              rashi: lagnas.ascRashi, 
                              nakshatraName: lagnaNak.name, 
                              pada: lagnaNak.pada, 
                              nakshatraIndex: lagnaNak.index,
                              isRetro: false,
                              isCombust: false,
                              pushkara: { isPushkara: false } as any
                            },
                            { 
                              id: 'AL', 
                              degree: alDeg % 30, 
                              rashi: d1EffectiveArudhas.AL, 
                              nakshatraName: alNak.name, 
                              pada: alNak.pada, 
                              nakshatraIndex: alNak.index,
                              isRetro: false,
                              isCombust: false,
                              pushkara: { isPushkara: false } as any
                            },
                            ...currentGrahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id)),
                            ...specialLagnasBelow,
                          ];

                          return displayBodies.map((g) => {
                            const ck = Object.entries(karakas).find(([k, gid]) => gid === g.id)?.[0];
                            let d9Rashi: Rashi;
                            if (g.id === 'Lg') d9Rashi = chart.vargaLagnas?.['D9'] || getNavRashi(lagnaDeg);
                            else if (g.id === 'AL') d9Rashi = getNavRashi(alDeg);
                            else if (g.id === 'Pranapada Lagna') d9Rashi = getNavRashi(plDeg);
                            else if (g.id === 'Indu Lagna') d9Rashi = getNavRashi(ilDeg);
                            else if (g.id === 'Bhrigu Bindu') d9Rashi = getNavRashi(bbDeg);
                            else d9Rashi = getNavamshaRashi(g.id as GrahaId);
                          
                          // Tara Calculation
                          const moon = currentGrahas.find(gr => gr.id === 'Mo');
                          const taraNames = ['JANMA', 'SAMPAT', 'VIPAT', 'KSHEMA', 'PRATYARI', 'SADHANA', 'VADHA', 'MITRA', 'ATI-MITRA'];
                          // Wrap into 0–8: JS `%` keeps the sign, so a nakshatra before the Moon's gave a negative index.
                          const taraDiff = moon && typeof g.nakshatraIndex === 'number' ? g.nakshatraIndex - moon.nakshatraIndex : 0;
                          const taraIdx = ((taraDiff % 9) + 9) % 9;
                          const tara = taraNames[taraIdx];
                          const taraColor = ['#94a3b8', '#10b981', '#ef4444', '#06b6d4', '#f59e0b', '#8b5cf6', '#dc2626', '#10b981', '#10b981'][taraIdx];

                          const formatDMS = (deg: number) => {
                            const d = Math.floor(deg);
                            const m = Math.floor((deg - d) * 60);
                            const s = Math.floor(((deg - d) * 60 - m) * 60);
                            return `${d}°${m.toString().padStart(2, '0')}'${s.toString().padStart(2, '0')}"`;
                          };

                          return (
                            <tr
                              key={g.id}
                              className={['Pranapada Lagna', 'Indu Lagna', 'Bhrigu Bindu'].includes(g.id) ? styles.rowSpecial : undefined}
                            >
                              <td style={{ padding: '0.4rem 0.5rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '1px' }}>
                                    <span style={{ fontWeight: 600, color: g.isRetro ? 'var(--dig-retro)' : 'inherit' }}>{
                                      g.id === 'Lg' ? t('essence.lagna')
                                      : g.id === 'Pranapada Lagna' ? t('essence.pranapada')
                                      : g.id === 'Indu Lagna' ? t('essence.indu')
                                      : g.id === 'Bhrigu Bindu' ? t('essence.bhrigu')
                                      : hi && (g.id in GRAHA_HI) ? GRAHA_HI[g.id as GrahaId]
                                      : g.id
                                    }</span>
                                    {g.isRetro && <span style={{ color: 'var(--dig-retro)', fontSize: 'var(--text-3xs)', fontWeight: 600 }}>ᴿ</span>}
                                  </div>
                                  {ck && <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, background: 'var(--surface-3)', padding: '1px 3px', borderRadius: '3px', opacity: 0.7 }}>{ck}</span>}
                                  {!isTinyMobile && (
                                    <>
                                      {g.isCombust && <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, border: '1px solid var(--combust)', color: 'var(--combust)', padding: '0px 2px', borderRadius: '3px' }}>C</span>}
                                      {g.pushkara?.isPushkara && <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, border: '1px solid var(--teal)', color: 'var(--teal)', padding: '0px 2px', borderRadius: '3px' }}>P</span>}
                                    </>
                                  )}
                                </div>
                              </td>
                              {!isTinyMobile && <td style={{ padding: '0.4rem 0.5rem', fontFamily: 'monospace', fontWeight: 600 }}>{formatDMS(g.degree)}</td>}
                              <td style={{ padding: '0.4rem 0.5rem' }}>
                                <div style={{ fontWeight: 600 }}>{nakName(g.nakshatraName, g.nakshatraIndex)} <span style={{ opacity: 0.5, fontWeight: 400 }}>({g.pada})</span></div>
                                <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: taraColor, letterSpacing: 0 }}>{hi ? termHi(tara) : tara}</div>
                              </td>
                              <td style={{ padding: '0.4rem 0.5rem', textAlign: 'right', fontWeight: 600 }}>
                                <span style={{ color: 'var(--text-gold)' }}>{rashiShort(g.rashi)}</span>
                                <span style={{ opacity: 0.4, fontWeight: 400, marginLeft: '4px' }}>({rashiShort(d9Rashi)})</span>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                      </tbody>
                    </table>
                  </SectionCard>

                  <div className={styles.karakaGrid}>
                    {KARAKA_ROLES.map((role) => {
                      const planetId = karakas[role.key];
                      const planet = currentGrahas.find(g => g.id === planetId);
                      const isAk = role.key === 'AK';
                      return (
                        <div
                          key={role.key}
                          className={isAk ? styles.karakaCardAk : styles.karakaCard}
                          title={t(`karaka.${role.key}`)}
                        >
                          <span className={styles.karakaRole}>{role.short}</span>
                          <span className={styles.karakaPlanet} style={{ color: grahaChartFill(planetId) }}>
                            {planetId}
                            {planet?.isRetro && (
                              <span style={{ color: 'var(--dig-retro)', fontSize: 'var(--text-3xs)', marginLeft: 1 }}>R</span>
                            )}
                          </span>
                          <span className={styles.karakaSign}>
                            {planet ? rashiShort(planet.rashi) : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className={styles.statusBar}>
                    <div className={styles.statusItem}>
                      <span className={styles.statusKey} style={{ color: 'var(--text-gold)' }}>AK</span>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
                        <span className={styles.statusVal}>{akGid}</span>
                        {chart.grahas.find(p => p.id === akGid)?.isRetro && (
                          <span style={{ color: 'var(--dig-retro)', fontSize: 'var(--text-3xs)', fontWeight: 600 }}>R</span>
                        )}
                      </div>
                      <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>
                        ({rashiShort(karakamshaRashi)})
                      </span>
                    </div>
                    <div className={styles.statusDivider} />
                    <div className={styles.statusItem}>
                      <span className={styles.statusKey} style={{ color: 'var(--teal)' }}>AL</span>
                      <span className={styles.statusVal}>{rashiShort(d1EffectiveArudhas.AL)}</span>
                    </div>
                  </div>

                  <SoulKarakaCard chart={chart} karakas={karakas} />
                  <KarakaLifeCard chart={chart} karakas={karakas} />
                </div>
              )}
    </>
  )
}
