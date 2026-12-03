'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import { interactiveTransition } from '@/lib/ui/transitions'
import { nakFromLon, PLANET_COLOR } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { NAK_DIRECTION } from './sbcAdvancedData'
import type { PredictMode } from './sbcAdvancedData'
import { getPlanetDirections, analyzeDirection } from './sbcAdvancedAnalysis'
import { SectionTitle } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'

/** Predict tab: lost objects, disease, travel and court modes. */
export function SbcAdvPredictTab({ s }: { s: SbcAdvancedState }) {
  const { transitRaw, isMobile, u, hi, DIRECTIONS, PREDICT_MODES, PLANET_NAME, nakShort, activeTab, predictMode, setPredictMode } = s
  return (
    <>
      {activeTab === 'predict' && (
          <div>
            <SectionTitle icon="" title={u('predictTitle')} sub={u('predictSub')} />

            {/* Mode selector */}
            <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap', marginBottom:'1.25rem' }}>
              {(Object.entries(PREDICT_MODES) as [PredictMode, typeof PREDICT_MODES[PredictMode]][]).map(([key, m]) => (
                <button
                  key={key}
                  onClick={() => setPredictMode(key)}
                  style={{
                    padding:'0.5rem 1rem', borderRadius:20, border:`1.5px solid ${predictMode===key ? m.color : 'var(--border-soft)'}`,
                    background: predictMode===key ? `${m.color}15` : 'var(--surface-2)',
                    color: predictMode===key ? m.color : 'var(--text-muted)',
                    fontWeight: predictMode===key ? 700 : 500,
                    fontSize:'0.75rem', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.4rem',
                    transition:interactiveTransition('0.2s'),
                  }}
                >
                  {m.icon && <span>{m.icon}</span>}<span>{m.label}</span>
                </button>
              ))}
            </div>

            {(() => {
              const mode = PREDICT_MODES[predictMode]
              const dp   = getPlanetDirections(transitRaw)

              // Compute verdict
              let pScore = 0
              mode.positiveDir.forEach(d => {
                const planets = dp[d]?.planets ?? []
                planets.forEach(p => {
                  if (['Ju','Ve','Me','Mo'].includes(p)) pScore += 2
                  else if (['Sa','Ma','Ra','Ke'].includes(p)) pScore -= 1
                })
              })
              mode.negativeDir.forEach(d => {
                const planets = dp[d]?.planets ?? []
                planets.forEach(p => {
                  if (['Sa','Ma','Ra','Ke'].includes(p)) pScore -= 2
                })
              })

              // Sig planet positions
              const sigPlanetInfo = mode.sigPlanets.map(p => {
                const g = transitRaw.find(g => g.id === p)
                if (!g) return null
                const nak = nakFromLon(g.lonSidereal)
                const dir = NAK_DIRECTION[nak] ?? '?'
                const isPositive = mode.positiveDir.includes(dir)
                const isNegative = mode.negativeDir.includes(dir)
                return { id: p, nak, dir, isPositive, isNegative, nakName: nakShort(nak) || '?' }
              }).filter(Boolean) as Array<{ id:string; nak:number; dir:string; isPositive:boolean; isNegative:boolean; nakName:string }>

              const verdict = pScore >= 4 ? { text:u('pv.high'), color:'#4db66a' }
                : pScore >= 2 ? { text:u('pv.fav'), color:'#a3c65a' }
                : pScore === 0 ? { text:u('pv.unc'), color:'#c9a84c' }
                : pScore >= -2 ? { text:u('pv.chal'), color:'#FF8C00' }
                : { text:u('pv.unfav'), color:'#e84040' }

              return (
                <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:'1.5rem' }}>

                  {/* Verdict card */}
                  <div style={{ background:`${verdict.color}0a`, border:`2px solid ${verdict.color}35`, borderRadius:14, padding:'1.25rem' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'1rem' }}>
                      {mode.icon && <span style={{ fontSize:'2rem' }}>{mode.icon}</span>}
                      <div>
                        <div style={{ fontWeight: 600, fontSize:'1rem', color:'var(--text-primary)' }}>{mode.label}</div>
                        <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>{u('modeAnalysis')}</div>
                      </div>
                    </div>

                    <div style={{ textAlign:'center', marginBottom:'1rem' }}>
                      <div style={{ fontSize:'1.4rem', fontWeight: 600, color:verdict.color }}>{verdict.text}</div>
                    </div>

                    {/* Sig planets */}
                    <div style={{ marginBottom:'0.875rem' }}>
                      <div style={{ fontSize:'0.62rem', fontWeight: 600, color:'var(--text-muted)', textTransform: 'none', marginBottom:'0.4rem' }}>{u('sigPlanets')}</div>
                      {sigPlanetInfo.map(sp => (
                        <div key={sp.id} style={{ display:'flex', alignItems:'center', gap:'0.5rem', padding:'0.4rem 0.6rem', borderRadius:8, background: sp.isPositive ? 'rgba(77,182,106,0.08)' : sp.isNegative ? 'rgba(232,64,64,0.08)' : 'var(--surface-2)', marginBottom:'0.3rem', border:`1px solid ${sp.isPositive ? 'rgba(77,182,106,0.25)' : sp.isNegative ? 'rgba(232,64,64,0.25)' : 'var(--border-soft)'}` }}>
                          <div style={{ width:20, height:20, borderRadius:'50%', background:PLANET_COLOR[sp.id as GrahaId]??'#888', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.55rem', color:'#fff', fontWeight: 600 }}>{sp.id}</div>
                          <span style={{ fontSize:'0.72rem', fontWeight: 600, color:'var(--text-primary)' }}>{PLANET_NAME[sp.id]}</span>
                          <span style={{ fontSize:'0.62rem', color:'var(--text-muted)' }}>{u('inNak', { nak: sp.nakName, dir: sp.dir })}</span>
                          <span style={{ marginLeft:'auto', fontSize:'0.6rem', fontWeight: 600, color: sp.isPositive ? '#4db66a' : sp.isNegative ? '#e84040' : '#c9a84c' }}>
                            {sp.isPositive ? u('favDir') : sp.isNegative ? u('unfavDir') : u('neutralDir')}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Directions summary */}
                    <div style={{ display:'flex', gap:'0.4rem', flexWrap:'wrap' }}>
                      <span style={{ fontSize:'0.6rem', color:'var(--text-muted)', alignSelf:'center' }}>{u('goodDirs')}</span>
                      {mode.positiveDir.map(d => {
                        const dp2 = dp[d]?.planets ?? []
                        const { color } = analyzeDirection(d, dp2, hi)
                        return <span key={d} style={{ padding:'1px 8px', borderRadius:10, fontSize:'0.62rem', fontWeight: 600, background:`${color}15`, color, border:`1px solid ${color}30` }}>{d}{dp2.length>0?` (${dp2.join(',')})`:''}</span>
                      })}
                    </div>
                  </div>

                  {/* Method guide */}
                  <div>
                    <div style={{ fontWeight: 600, fontSize:'0.78rem', color:'var(--text-primary)', marginBottom:'0.75rem' }}>{u('method', { mode: mode.label })}</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:'0.4rem' }}>
                      {mode.method.map((step, i) => (
                        <div key={i} style={{ display:'flex', gap:'0.6rem', padding:'0.55rem 0.7rem', borderRadius:10, background:'var(--surface-2)' }}>
                          <span style={{ color:mode.color, fontWeight: 600, fontSize:'0.68rem', flexShrink:0, minWidth:'1.2rem' }}>{i+1}.</span>
                          <span style={{ fontSize:'0.68rem', color:'var(--text-secondary)', lineHeight:1.45 }}>{step}</span>
                        </div>
                      ))}
                    </div>

                    {/* Direction guide for this mode */}
                    <div style={{ marginTop:'0.875rem', padding:'0.75rem', background:`${mode.color}08`, border:`1px solid ${mode.color}25`, borderRadius:12 }}>
                      <div style={{ fontWeight: 600, fontSize:'0.68rem', color:mode.color, marginBottom:'0.5rem' }}>{u('dirReading')}</div>
                      <div style={{ display:'grid', gridTemplateColumns:isMobile ? '1fr' : '1fr 1fr', gap:'0.5rem', fontSize:'0.65rem' }}>
                        <div>
                          <div style={{ color:'#4db66a', fontWeight: 600, marginBottom:'0.25rem' }}>{u('posDirs')}</div>
                          {mode.positiveDir.map(d => <div key={d} style={{ color:'var(--text-secondary)' }}>{d} — {DIRECTIONS[d]?.name}: {DIRECTIONS[d]?.general[0]}</div>)}
                        </div>
                        <div>
                          <div style={{ color:'#e84040', fontWeight: 600, marginBottom:'0.25rem' }}>{u('negDirs')}</div>
                          {mode.negativeDir.map(d => <div key={d} style={{ color:'var(--text-secondary)' }}>{d} — {DIRECTIONS[d]?.name}: {DIRECTIONS[d]?.general[0]}</div>)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        )}
    </>
  )
}
