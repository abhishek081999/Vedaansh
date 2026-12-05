'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import { cn } from '@/lib/ui/cn'
import { analyzeDirection } from './sbcAdvancedAnalysis'
import { SectionTitle } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'
import css from './SbcAdvPrashnaTab.module.css'

/** Prashna tab: question category picker and the directional verdict. */
export function SbcAdvPrashnaTab({ s }: { s: SbcAdvancedState }) {
  const { isMobile, u, hi, DIRECTIONS, PRASHNA_CATEGORIES, activeTab, prashnaQuery, setPrashnaQuery, dirMap, pResult } = s
  return (
    <>
      {activeTab === 'prashna' && (
          <div className={cn(css.root, isMobile && css.mobile)}>
            <SectionTitle icon="" title={u('prashnaTitle')} sub={u('prashnaSub')} />

            <div className={css.grid}>

              {/* Question selector */}
              <div>
                <div className={css.selectHead}>{u('selectQ')}</div>
                <div className={css.catList}>
                  {PRASHNA_CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setPrashnaQuery(cat.id)}
                      className={cn(css.catBtn, prashnaQuery === cat.id && css.on)}
                    >
                      {cat.icon && <span className={css.catIcon}>{cat.icon}</span>}
                      <div className={css.catBody}>
                        <div className={css.catLabel}>{cat.label}</div>
                        <div className={css.catDesc}>{cat.description}</div>
                      </div>
                      {prashnaQuery === cat.id && <span className={css.catCheck}>✓</span>}
                    </button>
                  ))}
                </div>

                {/* Current moment info */}
                <div className={css.momentBox}>
                  <strong className={css.momentStrong}>{u('momentLabel')}</strong> {u('moment')}
                </div>
              </div>

              {/* Verdict */}
              <div>
                <div
                  className={css.verdictCard}
                  style={{ background: `${pResult.color}0a`, border: `2px solid ${pResult.color}35` }}
                >
                  <div className={css.verdictHead}>
                    <div className={css.verdictDotWrap}>
                      <span aria-hidden className={css.verdictDot} style={{ background: pResult.color }} />
                    </div>
                    <div className={css.verdictText} style={{ color: pResult.color }}>{pResult.verdict}</div>
                    <div className={css.confidenceRow}>{u('confidence')} <strong className={css.confStrong} style={{ color: pResult.color }}>{pResult.confidence}%</strong></div>
                  </div>

                  {/* Confidence bar */}
                  <div className={css.confBar}>
                    <div
                      className={css.confFill}
                      style={{
                        width: `${pResult.confidence}%`,
                        background: `linear-gradient(90deg, ${pResult.color}, ${pResult.color}88)`,
                      }}
                    />
                  </div>

                  <div className={css.recBox}>
                    {pResult.recommendation}
                  </div>
                </div>

                {/* Factor breakdown */}
                <div className={css.factorsHead}>{u('factors')}</div>
                <div className={css.factorList}>
                  {pResult.reasons.map((r, i) => (
                    <div key={i} className={cn(css.factorRow, r.positive ? css.pos : css.neg)}>
                      <span className={css.factorArrow}>{r.positive ? '↑' : '↓'}</span>
                      <span className={cn(css.factorText, r.positive ? css.pos : css.neg)}>{r.text}</span>
                    </div>
                  ))}
                  {pResult.reasons.length === 0 && (
                    <div className={css.emptyReasons}>{u('loadTransit')}</div>
                  )}
                </div>

                {/* Ideal directions for this query */}
                <div className={css.idealBox}>
                  <div className={css.idealHead}>{u('idealDirs')}</div>
                  <div className={css.idealChips}>
                    {(PRASHNA_CATEGORIES.find(c=>c.id===prashnaQuery)?.idealDir ?? []).map(d => {
                      const info = DIRECTIONS[d]
                      const dp   = dirMap[d]?.planets ?? []
                      const { color } = analyzeDirection(d, dp, hi)
                      return (
                        <div
                          key={d}
                          className={css.idealChip}
                          style={{ background: `${color}15`, border: `1px solid ${color}35` }}
                        >
                          <span className={css.idealDir} style={{ color }}>{d}</span>
                          <span className={css.idealName}>{info?.name}</span>
                          {dp.length > 0 && <span className={css.idealPlanets} style={{ color }}>{dp.map(p=>p).join(',')}</span>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
    </>
  )
}
