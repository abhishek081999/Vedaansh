'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import { PLANET_COLOR } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { analyzeDirection } from './sbcAdvancedAnalysis'
import { SectionTitle, DirectionCompass } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'

/** Directions tab: compass and the eight directions with their planets. */
export function SbcAdvDirectionsTab({ s }: { s: SbcAdvancedState }) {
  const { isMobile, u, hi, DIRECTIONS, PLANET_NAME, activeTab, expandedDir, setExpandedDir, dirMap, natalDirMap } = s
  return (
    <>
      {activeTab === 'directions' && (
          <div>
            <SectionTitle icon="" title={u('dirTitle')} sub={u('dirSub')} />

            <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:'1.5rem', alignItems:'start' }}>

              {/* Compass SVG */}
              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'0.75rem' }}>
                <DirectionCompass dirMap={dirMap} natalDirMap={natalDirMap} isMobile={isMobile} />
                <div style={{ width:'100%', padding:'0.65rem 0.875rem', background:'rgba(201,168,76,0.06)', borderRadius:10, fontSize:'0.68rem', color:'var(--text-muted)', lineHeight:1.5, textAlign:'center' }}>
                  <strong style={{ color:'var(--text-gold)' }}>{u('legendLabel')}</strong> {u('legend')}
                </div>
                {/* Planet legend */}
                <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem', justifyContent:'center' }}>
                  {Object.entries(PLANET_NAME).slice(0,9).map(([id, name]) => (
                    <div key={id} style={{ display:'flex', alignItems:'center', gap:'0.25rem' }}>
                      <div style={{ width:10, height:10, borderRadius:'50%', background:PLANET_COLOR[id as GrahaId] ?? '#888' }} />
                      <span style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>{name}</span>
                    </div>
                  ))}
                </div>
                <div style={{ width:'100%', display:'grid', gridTemplateColumns:isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))', gap:'0.35rem' }}>
                  {Object.keys(DIRECTIONS).map((d) => (
                    <div key={d} style={{ background:'var(--surface-2)', border:'1px solid var(--border-soft)', borderRadius:8, padding:'0.35rem', textAlign:'center' }}>
                      <div style={{ fontSize:'0.58rem', color:'var(--text-muted)' }}>{d}</div>
                      <div style={{ fontSize:'0.62rem', color:'var(--text-secondary)' }}>
                        {u('tn', { t: (dirMap[d]?.planets ?? []).length, n: (natalDirMap[d]?.planets ?? []).length })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Direction cards */}
              <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
                {Object.entries(DIRECTIONS).map(([key, info]) => {
                  const dp      = dirMap[key]?.planets ?? []
                  const { score, verdict, color } = analyzeDirection(key, dp, hi)
                  const isExpanded = expandedDir === key

                  return (
                    <div key={key} style={{ background:'var(--surface-2)', borderRadius:12, border:`1.5px solid ${color}28`, overflow:'hidden' }}>
                      <button
                        onClick={() => setExpandedDir(isExpanded ? null : key)}
                        style={{ width:'100%', display:'flex', alignItems:'center', gap:'0.65rem', padding:'0.65rem 0.875rem', background:'none', border:'none', cursor:'pointer', textAlign:'left' }}
                      >
                        {/* Direction icon + score */}
                        <span aria-hidden style={{ width:8, height:8, borderRadius:'50%', background:color, flexShrink:0 }} />
                        <div style={{ flex:1 }}>
                          <div style={{ fontWeight: 600, fontSize:isMobile ? '0.74rem' : '0.8rem', color:'var(--text-primary)', display:'flex', alignItems:'center', gap:'0.4rem', flexWrap:'wrap' }}>
                            <span style={{ color }}>{key}</span>
                            <span>— {info.name}</span>
                            {!isMobile && <span style={{ fontSize:'0.62rem', color:'var(--text-muted)' }}>{info.deity}</span>}
                          </div>
                          <div style={{ fontSize:'0.62rem', color:'var(--text-muted)' }}>{info.element} · {info.sanskrit}</div>
                        </div>
                        {/* Planets present */}
                        <div style={{ display:'flex', gap:'0.2rem', flexShrink:0 }}>
                          {dp.map(p => (
                            <div key={p} style={{ width:20, height:20, borderRadius:'50%', background:PLANET_COLOR[p as GrahaId]??'#888', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.55rem', fontWeight: 600, color:'#fff' }} title={PLANET_NAME[p]}>
                              {p}
                            </div>
                          ))}
                          {dp.length === 0 && <span style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>{u('empty')}</span>}
                        </div>
                        {!isMobile && <span style={{ fontSize:'0.62rem', fontWeight: 600, padding:'2px 7px', borderRadius:10, background:`${color}15`, color, border:`1px solid ${color}30`, flexShrink:0, marginLeft:'0.25rem' }}>{verdict}</span>}
                        <span style={{ color:'var(--text-muted)', fontSize:'0.7rem', transform: isExpanded ? 'rotate(180deg)' : 'none', transition:'transform 0.2s' }}>▾</span>
                      </button>

                      {isExpanded && (
                        <div style={{ padding:'0 0.875rem 0.875rem', borderTop:'1px solid var(--border-soft)' }}>
                          <div style={{ paddingTop:'0.65rem', display:'grid', gridTemplateColumns:isMobile ? '1fr' : '1fr 1fr', gap:'0.75rem', fontSize:'0.68rem' }}>
                            <div>
                              <div style={{ fontWeight: 600, color:'var(--teal)', marginBottom:'0.3rem', fontSize:'0.62rem', textTransform: 'none' }}>{u('ifBenefic')}</div>
                              {info.benefic.map(b => <div key={b} style={{ color:'var(--text-secondary)', lineHeight:1.45, marginBottom:2 }}>↑ {b}</div>)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color:'var(--rose)', marginBottom:'0.3rem', fontSize:'0.62rem', textTransform: 'none' }}>{u('ifMalefic')}</div>
                              {info.malefic.map(b => <div key={b} style={{ color:'var(--text-secondary)', lineHeight:1.45, marginBottom:2 }}>↓ {b}</div>)}
                            </div>
                          </div>
                          <div style={{ marginTop:'0.65rem', padding:'0.5rem 0.65rem', background:`${color}08`, borderRadius:8 }}>
                            <div style={{ fontSize:'0.62rem', fontWeight: 600, color, marginBottom:'0.25rem' }}>{u('bestFor')}</div>
                            <div style={{ fontSize:'0.65rem', color:'var(--text-secondary)', lineHeight:1.4 }}>{info.bestFor.join(' · ')}</div>
                          </div>
                          {/* Currently placed planets */}
                          {dp.length > 0 && (
                            <div style={{ marginTop:'0.5rem', padding:'0.5rem 0.65rem', background:'var(--surface-3)', borderRadius:8 }}>
                              <div style={{ fontSize:'0.62rem', fontWeight: 600, color:'var(--text-muted)', marginBottom:'0.25rem' }}>{u('placed')}</div>
                              {dp.map(p => {
                                const isMal = ['Sa','Ma','Ra','Ke'].includes(p)
                                return (
                                  <div key={p} style={{ display:'flex', alignItems:'center', gap:'0.4rem', fontSize:'0.68rem', marginBottom:2 }}>
                                    <div style={{ width:8, height:8, borderRadius:'50%', background:PLANET_COLOR[p as GrahaId]??'#888' }} />
                                    <span style={{ fontWeight: 600, color:PLANET_COLOR[p as GrahaId]??'var(--text-secondary)' }}>{PLANET_NAME[p]}</span>
                                    <span style={{ color: isMal ? 'var(--rose)' : 'var(--teal)', fontSize:'0.62rem' }}>
                                      {isMal ? info.malefic[0] : info.benefic[0]}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
    </>
  )
}
