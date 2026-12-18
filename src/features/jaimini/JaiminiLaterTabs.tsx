'use client'
// Region of the Jaimini panel. Reads what it needs from useJaiminiPanel().
import { DashaNode } from '@/types/astrology'
import { isKnRaoCharaForward } from '@/lib/engine/dasha/chara'
import { DashaTree } from '@/features/dasha/DashaTree'
import { JaiminiAllDashas } from '@/features/jaimini/JaiminiInsights'
import { DashaReadingCard } from '@/features/jaimini/JaiminiReadings'
import styles from './JaiminiPanel.module.css'
import { JaiminiMarriageSection } from './jaiminiShared'
import type { JaiminiPanelState } from './useJaiminiPanel'

/** Marriage, board and dasha tabs. */
export function JaiminiLaterTabs({ s }: { s: JaiminiPanelState }) {
  const { chart, t, lang, lagnas, karakas, activeTab, method, charaDashaMode, setCharaDashaMode, activeCharaDashas, boardSystems, dashaTitle, dwaraRashi, antarRashi, mandookNote, arudhaBphsMode, d1EffectiveArudhas, karakamshaRashi, akInD9, renderInsight } = s
  return (
    <>
      {activeTab === 'marriage' && (
                <div className={styles.tabStack}>
                  <JaiminiMarriageSection chart={chart} lang={lang} />
                </div>
              )}

              {activeTab === 'board' && (
                <div className={styles.tabStack}>
                  <JaiminiAllDashas
                    chart={chart}
                    karakas={karakas}
                    method={method}
                    systems={boardSystems}
                    anchors={{
                      karakamsha: akInD9 ? karakamshaRashi : undefined,
                      upapada: d1EffectiveArudhas.A12,
                      A2: d1EffectiveArudhas.A2,
                      A4: d1EffectiveArudhas.A4,
                      A5: d1EffectiveArudhas.A5,
                      A7: d1EffectiveArudhas.A7,
                      A10: d1EffectiveArudhas.A10,
                    }}
                  />
                </div>
              )}

              {activeTab === 'dashas' && (
                <div className={styles.tabStack}>
                  <div className={styles.dashaCard}>
                    {mandookNote && (
                      <p style={{ margin: '0 0 0.75rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                        {mandookNote.text}
                      </p>
                    )}
                    <div className={styles.dashaHeader}>
                      <div className={styles.dashaTitle}>{dashaTitle}</div>
                      <select
                        value={charaDashaMode}
                        onChange={(e) => setCharaDashaMode(e.target.value as 'chara' | 'chara_fe' | 'mandook' | 'sthir' | 'navamsha' | 'brahma')}
                        className={styles.dashaSelect}
                        aria-label={t('dasha.aria')}
                      >
                        <option value="chara">{t('dasha.chara')}</option>
                        <option value="chara_fe">{t('dasha.charaFe')}</option>
                        <option value="mandook">{method === 'practical' ? t('dasha.mandookPractical') : t('dasha.mandookRao')}</option>
                        <option value="sthir">{method === 'practical' ? t('dasha.sthirPractical') : t('dasha.sthirBrahma')}</option>
                        <option value="navamsha">{t('dasha.navamsha')}</option>
                        <option value="brahma">{t('dasha.brahma')}</option>
                      </select>
                    </div>
                    <div className={styles.dashaBody}>
                      <DashaTree
                        nodes={activeCharaDashas as DashaNode[]}
                        birthDate={new Date(chart.meta.birthDate)}
                        maxDepth={3}
                        lazyExpand={false}
                      />
                    </div>
                  </div>
                  <DashaReadingCard
                    sign={dwaraRashi}
                    antarSign={antarRashi}
                    upapada={d1EffectiveArudhas.A12}
                    karakamsha={akInD9 ? karakamshaRashi : undefined}
                    chart={chart}
                    roleOf={karakas.roleOf}
                    applyPadaExceptions={arudhaBphsMode}
                    sequenceForward={
                      charaDashaMode === 'chara'
                        ? isKnRaoCharaForward(lagnas.ascRashi)
                        : charaDashaMode === 'chara_fe'
                          ? lagnas.ascRashi % 2 === 1
                          : undefined
                    }
                  />
                  {renderInsight('gateway')}
                </div>
              )}
    </>
  )
}
