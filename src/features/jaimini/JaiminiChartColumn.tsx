'use client'
// Region of the Jaimini panel. Reads what it needs from useJaiminiPanel().
import { getRashiDrishti } from '@/lib/engine/jaimini'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Minus, Type, Scaling, Maximize, Settings, RotateCw } from 'lucide-react'
import { JAIMINI_METHODS, type JaiminiMethod } from '@/lib/engine/jaimini/method'
import { cn } from '@/lib/ui/cn'
import styles from './JaiminiPanel.module.css'
import { segClass, ArudhaToggle } from './jaiminiShared'
import type { JaiminiPanelState } from './useJaiminiPanel'

/** Chart column: Jaimini chakra, settings, aspect details for the selected sign. */
export function JaiminiChartColumn({ s }: { s: JaiminiPanelState }) {
  const { t, rashiName, rashiShort, method, setMethod, selectedAspectSign, setGlobalChartStyle, chartStyle, activeVarga, setActiveVarga, activeLagnaRef, setActiveLagnaRef, rotationHouse, setRotationHouse, showSettings, setShowSettings, vizMode, setVizMode, arScale, setArScale, plScale, setPlScale, chartScale, setChartScale, showArudhaOverlay, setShowArudhaOverlay, arudhaBphsMode, setArudhaBphsMode, isMobile, isTinyMobile, mobileChartVarga, setMobileChartVarga, d1Grahas, d9Grahas, d1EffectiveArudhas, d9EffectiveArudhas, d1ArudhaDiffCount, d9ArudhaDiffCount, argalaInterventions, renderJaiminiChartBlock, panelPad } = s
  return (
    <>
      <section className={cn('card-glass', styles.colChart)} style={{
          padding: panelPad,
          borderRadius: 'var(--r-md)',
          background: 'var(--surface-1)',
          border: isTinyMobile ? 'none' : '1px solid var(--border-soft)',
          boxShadow: 'none',
        }}>
          <div className={styles.headerRow}>
            <div>
              <h1 className={styles.pageTitle}>{t('header.title')}</h1>
              <p className={styles.pageSubtitle}>{t('header.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={() => setGlobalChartStyle(chartStyle === 'south' ? 'north' : 'south')}
              className={styles.styleToggle}
              aria-label={t('chart.switchTo', { style: chartStyle === 'south' ? t('chart.north') : t('chart.south') })}
            >
              {chartStyle === 'south' ? 'S' : 'N'}
            </button>
          </div>

          <div style={{ margin: '0.5rem 0' }}>
            <label style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-muted)' }}>
              {t('method.label')}{' '}
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as JaiminiMethod)}
                className={styles.dashaSelect}
                title={t(`method.${method}.topic`)}
              >
                {JAIMINI_METHODS.map(m => (
                  <option key={m.id} value={m.id}>{m.code} · {t(`method.${m.id}.name`)}</option>
                ))}
              </select>
            </label>
          </div>

          <div className={styles.controlsRow}>
            <div className={cn(styles.segGroup, 'scrollbar-hide')}>
              {(['drishti', 'argala', 'both'] as const).map(m => (
                <button key={m} type="button" onClick={() => setVizMode(m)} className={segClass(vizMode === m)}>
                  {t(`viz.${m}`)}
                </button>
              ))}
            </div>
            <ArudhaToggle label={t('chart.arudha')} value={showArudhaOverlay} onChange={setShowArudhaOverlay} />
            <ArudhaToggle label={t('chart.bphs')} value={arudhaBphsMode} onChange={setArudhaBphsMode} disabled={!showArudhaOverlay} />
            <button
              type="button"
              onClick={() => setShowSettings(s => !s)}
              className={cn(styles.settingsBtn, showSettings && styles.settingsBtnActive)}
            >
              <Settings size={12} />
              {isTinyMobile ? t('chart.settingsShort') : t('chart.settings')}
            </button>
            <div className={cn(styles.segGroup, 'scrollbar-hide')}>
              {(['natal', 'AL', 'KL', 'dasha', 'house'] as const).map(ref => (
                <button
                  key={ref}
                  type="button"
                  onClick={() => setActiveLagnaRef(ref)}
                  className={segClass(activeLagnaRef === ref)}
                >
                  {ref === 'house' ? `H${rotationHouse}` : ref}
                </button>
              ))}
            </div>
          </div>

          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                style={{ overflow: 'hidden', marginBottom: '1rem' }}
              >
                  <div className={styles.settingsPanel}>
                  <div className={styles.settingsHeader}>
                    <div className={styles.settingsTitle}>
                      <Settings size={18} style={{ color: 'var(--gold)' }} />
                      {t('chart.configTitle')}
                    </div>
                    <button type="button" onClick={() => setShowSettings(false)} className="btn-sm btn-ghost" style={{ padding: '2px 8px' }}>{t('chart.close')}</button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.25rem' }}>
                    {/* Lagna Rotation */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none' }}>
                        <RotateCw size={12} />
                        {t('chart.lagnaReference')}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                        {[
                          { id: 'natal', label: t('chart.refNatal'), sub: t('chart.refNatalSub') },
                          { id: 'AL',    label: t('chart.refArudha'), sub: t('chart.refArudhaSub') },
                          { id: 'KL',    label: t('chart.refKarakamsha'), sub: t('chart.refKarakamshaSub') },
                          { id: 'dasha', label: t('chart.refDasha'), sub: t('chart.refDashaSub') },
                          { id: 'house', label: t('chart.refHouse', { n: rotationHouse }), sub: t('chart.refHouseSub') }
                        ].map(ref => (
                          <button
                            key={ref.id}
                            onClick={() => setActiveLagnaRef(ref.id as any)}
                            style={{
                              padding: '0.5rem', borderRadius: '6px', textAlign: 'left',
                              background: activeLagnaRef === ref.id ? 'var(--gold-faint)' : 'var(--surface-2)',
                              border: `1px solid ${activeLagnaRef === ref.id ? 'var(--gold-soft)' : 'var(--border-soft)'}`,
                              color: activeLagnaRef === ref.id ? 'var(--gold)' : 'var(--text-primary)',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>{ref.label}</div>
                            <div style={{ fontSize: 'var(--text-3xs)', opacity: 0.6 }}>{ref.sub}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                       {/* Varga Selector */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none' }}>{t('chart.vargaChart')}</div>
                        <select
                          value={activeVarga}
                          onChange={(e) => setActiveVarga(e.target.value)}
                          className="input"
                          style={{ fontSize: 'var(--text-sm)', padding: '0.4rem' }}
                        >
                          {['D1', 'D9', 'D10', 'D60', 'D7', 'D2', 'D3', 'D4', 'D12', 'D16', 'D20', 'D24', 'D30'].map(v => (
                            <option key={v} value={v}>{v} — {v === 'D1' ? t('chart.rashi') : v === 'D9' ? t('chart.navamsha') : v === 'D10' ? t('chart.dasamsha') : v}</option>
                          ))}
                        </select>
                      </div>

                      {/* Manual House Selector */}
                      {activeLagnaRef === 'house' && (
                        <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.5rem', background: 'var(--surface-2)', borderRadius: '6px', border: '1px solid var(--gold-soft)' }}>
                           <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--gold)', textTransform: 'none' }}>{t('chart.referenceHouse')}</div>
                           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '4px' }}>
                              {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                                <button
                                  key={h}
                                  onClick={() => setRotationHouse(h)}
                                  style={{
                                    padding: '4px 0', fontSize: 'var(--text-3xs)', fontWeight: 600, borderRadius: '4px',
                                    background: rotationHouse === h ? 'var(--gold)' : 'var(--surface-3)',
                                    color: rotationHouse === h ? 'var(--surface-1)' : 'var(--text-primary)',
                                    border: 'none', cursor: 'pointer'
                                  }}
                                >
                                  {h}
                                </button>
                              ))}
                           </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Scaling Controls */}
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '1rem', borderTop: '1px solid var(--border-soft)', paddingTop: '1rem' }}>
                     {[
                       { id: 'chart', label: t('chart.zoom'), val: chartScale, set: setChartScale, icon: <Maximize size={14}/>, min: 0.5, max: 2.0 },
                       { id: 'arudha', label: t('chart.arudhaScale'), val: arScale, set: setArScale, icon: <Scaling size={14}/>, min: 0.6, max: 2.5 },
                       { id: 'planet', label: t('chart.planet'), val: plScale, set: setPlScale, icon: <Type size={14}/>, min: 0.6, max: 2.5 }
                     ].map(s => (
                       <div key={s.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ color: 'var(--gold)' }}>{s.icon}</span>
                            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>{s.label}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button onClick={() => s.set(v => Math.max(s.min, v - 0.1))} style={{ width: 24, height: 24, borderRadius: '4px', background: 'var(--surface-3)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}><Minus size={10}/></button>
                            <span style={{ minWidth: '2.2rem', textAlign: 'center', fontSize: 'var(--text-xs)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{Math.round(s.val * 100)}%</span>
                            <button onClick={() => s.set(v => Math.min(s.max, v + 0.1))} style={{ width: 24, height: 24, borderRadius: '4px', background: 'var(--surface-3)', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}><Plus size={10}/></button>
                          </div>
                       </div>
                     ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {isMobile && (
            <div className={styles.vargaToggle}>
              {([
                { id: 'D1' as const, label: 'D1', sub: t('chart.rashi') },
                { id: 'D9' as const, label: 'D9', sub: t('chart.navamsha') },
              ]).map(({ id, label, sub }) => {
                const active = mobileChartVarga === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMobileChartVarga(id)}
                    className={cn(styles.vargaBtn, active && styles.vargaBtnActive)}
                  >
                    <span className={styles.vargaBtnLabel}>{label}</span>
                    <span className={styles.vargaBtnSub}>{sub}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className={cn('jaimini-chart-wrap', styles.chartStage)}>
            {isMobile ? (
              mobileChartVarga === 'D1'
                ? renderJaiminiChartBlock(t('chart.d1Rashi'), 'D1', d1Grahas, d1EffectiveArudhas, d1ArudhaDiffCount)
                : renderJaiminiChartBlock(t('chart.d9Navamsha'), 'D9', d9Grahas, d9EffectiveArudhas, d9ArudhaDiffCount)
            ) : (
              <>
                {renderJaiminiChartBlock(t('chart.d1Rashi'), 'D1', d1Grahas, d1EffectiveArudhas, d1ArudhaDiffCount)}
                {renderJaiminiChartBlock(t('chart.d9Navamsha'), 'D9', d9Grahas, d9EffectiveArudhas, d9ArudhaDiffCount)}
              </>
            )}
          </div>
          
          {selectedAspectSign && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={styles.aspectPanel}
            >
              <div className={styles.aspectHeader}>
                <div className={styles.aspectTitle}>{rashiName(selectedAspectSign)}</div>
                <span className={styles.aspectBadge}>{t('chart.layer', { mode: t(`viz.${vizMode}`) })}</span>
              </div>

              <div className={styles.aspectSection}>
                {(vizMode === 'drishti' || vizMode === 'both') && (
                  <div>
                    <div className={styles.aspectSectionLabel}>{t('chart.rashiDrishti')}</div>
                    <div className={styles.aspectChips}>
                      {getRashiDrishti(selectedAspectSign).map(a => (
                        <span key={a} className={styles.aspectChip}>{rashiShort(a)}</span>
                      ))}
                    </div>
                  </div>
                )}

                {(vizMode === 'argala' || vizMode === 'both') && (
                  <div>
                    <div className={styles.aspectSectionLabel}>{t('chart.argalaIntervention')}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {argalaInterventions.map(a => (
                        <div key={a.id} className={styles.argalaRow}>
                          <div className={styles.argalaRowHeader}>
                            <span className={styles.argalaHouse}>{t('chart.houseLine', { house: a.id, sign: rashiShort(a.aSign) })}</span>
                            <span className={styles.argalaTheme}>{t(`argalaTheme.${a.id}`)}</span>
                          </div>
                          {a.occupants.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                              {a.occupants.map(occ => (
                                <div key={occ.id} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <span style={{ fontWeight: 600, color: occ.isBlocked ? 'var(--combust)' : 'var(--teal)' }}>{occ.id}</span>
                                  <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-secondary)', fontWeight: 600 }}>Q{occ.quarter}</span>
                                  {occ.isBlocked && (
                                    <span style={{ fontSize: 'var(--text-3xs)', color: 'var(--combust)', fontWeight: 600 }}>
                                      {t('chart.blockedBy', { ids: occ.blockerIds.join(', ') })}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-3xs)', fontStyle: 'normal' }}>{t('chart.noInfluence')}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </section>
    </>
  )
}
