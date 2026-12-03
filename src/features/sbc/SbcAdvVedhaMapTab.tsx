'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import type { VedhaResult } from '@/lib/engine/sarvatobhadra'
import { nakFromLon, PLANET_COLOR, PLANET_SYMBOL } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { NAK_DIRECTION, VEDHA_PAIRS } from './sbcAdvancedData'
import { SectionTitle } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'

/** Vedha map tab: current vedhas and the 27 × 27 classical vedha table. */
export function SbcAdvVedhaMapTab({ s }: { s: SbcAdvancedState }) {
  const { transitRaw, analysis, isMobile, u, DIRECTIONS, PLANET_NAME, NAKSHATRA_NAMES, nakShort, activeTab, currentMoonNak } = s
  return (
    <>
      {activeTab === 'vedhamap' && (
          <div>
            <SectionTitle icon="" title={u('vedhaTitle')} sub={u('vedhaSub')} />

            {/* Moon's current vedha */}
            {currentMoonNak >= 0 && (
              <div style={{ padding:'0.875rem 1rem', background:'rgba(201,168,76,0.08)', border:'2px solid rgba(201,168,76,0.3)', borderRadius:12, marginBottom:'1.25rem', display:'flex', alignItems:'center', gap:'1rem', flexWrap:'wrap' }}>
                <span style={{ fontSize:'1.5rem' }}></span>
                <div>
                  <div style={{ fontWeight: 600, fontSize:'0.88rem', color:'var(--text-gold)' }}>{u('moonIn', { nak: NAKSHATRA_NAMES[currentMoonNak] ?? '', n: currentMoonNak + 1 })}</div>
                  <div style={{ fontSize:'0.68rem', color:'var(--text-muted)' }}>
                    {u('createsVedha', { list: (VEDHA_PAIRS[currentMoonNak] ?? []).map(n => NAKSHATRA_NAMES[n]).join(', ') })}
                  </div>
                </div>
                <div style={{ marginLeft:'auto', display:'flex', gap:'0.35rem', flexWrap:'wrap' }}>
                  {(VEDHA_PAIRS[currentMoonNak] ?? []).map(n => (
                    <span key={n} style={{ padding:'2px 8px', borderRadius:10, background:'rgba(232,64,64,0.12)', color:'#e84040', fontSize:'0.62rem', fontWeight: 600, border:'1px solid rgba(232,64,64,0.25)' }}>
                      {nakShort(n)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Active vedha from transits */}
            {(analysis?.vedhas ?? []).length > 0 && (
              <div style={{ marginBottom:'1.25rem' }}>
                <div style={{ fontWeight: 600, fontSize:'0.8rem', color:'var(--text-primary)', marginBottom:'0.65rem' }}>{u('activeVedhas')}</div>
                <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap:'0.5rem' }}>
                  {(analysis?.vedhas ?? []).slice(0, 10).map((v: VedhaResult, i: number) => (
                    <div key={i} style={{
                      display:'flex', alignItems:'center', gap:'0.6rem', padding:'0.5rem 0.7rem', borderRadius:10,
                      background: v.isMalefic ? 'rgba(232,64,64,0.06)' : 'rgba(77,182,106,0.06)',
                      border:`1px solid ${v.isMalefic ? 'rgba(232,64,64,0.2)' : 'rgba(77,182,106,0.2)'}`,
                    }}>
                      <div style={{ width:20, height:20, borderRadius:'50%', background:PLANET_COLOR[v.planet as GrahaId]??'#888', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.55rem', color:'#fff', fontWeight: 600 }}>{PLANET_SYMBOL[v.planet as GrahaId]}</div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:'0.72rem', fontWeight: 600, color: v.isMalefic ? 'var(--rose)' : 'var(--teal)' }}>
                          {PLANET_NAME[v.planet]} {v.isMalefic ? u('malefic') : u('benefic')}
                        </div>
                        <div style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>
                          {u('vedhaIn', { nak: nakShort(v.sourceNak), n: v.affectedNakshatras.length })}
                        </div>
                      </div>
                      <span style={{ fontSize:'0.58rem', fontWeight: 600, color: v.isMalefic ? '#e84040' : '#4db66a' }}>
                        {v.isMalefic ? '' : '✓'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* All 27 vedha pairs table */}
            <div style={{ fontWeight: 600, fontSize:'0.8rem', color:'var(--text-primary)', marginBottom:'0.65rem' }}>{u('allPairs')}</div>
            <div style={{ overflowX:'auto', WebkitOverflowScrolling:'touch' }}>
              <table style={{ width:'100%', minWidth:isMobile ? 700 : '100%', borderCollapse:'collapse', fontSize:isMobile ? '0.64rem' : '0.7rem' }}>
                <thead>
                  <tr style={{ background:'rgba(201,168,76,0.08)' }}>
                    {[u('th.num'), u('th.nak'), u('th.dir'), u('th.partners'), u('th.status')].map(h => (
                      <th key={h} style={{ padding:'0.45rem 0.6rem', textAlign:'left', color:'var(--text-muted)', fontWeight: 600, fontSize:'0.58rem', textTransform: 'none', letterSpacing: 0, whiteSpace:'nowrap', borderBottom:'1px solid var(--border)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length:27 }, (_, i) => {
                    const nakName   = NAKSHATRA_NAMES[i]
                    const vedhaIdxs = VEDHA_PAIRS[i] ?? []
                    const dir       = NAK_DIRECTION[i]
                    const dirInfo   = DIRECTIONS[dir]
                    const isMoonHere = currentMoonNak === i
                    // Is any transit planet in this nakshatra?
                    const planetHere = transitRaw.find(g => !['Ur','Ne','Pl'].includes(g.id) && nakFromLon(g.lonSidereal) === i)
                    const isActive   = !!planetHere

                    return (
                      <tr key={i} style={{ borderBottom:'1px solid var(--surface-3)', background: isMoonHere ? 'rgba(201,168,76,0.06)' : isActive ? 'rgba(139,92,246,0.04)' : i%2===0?'transparent':'rgba(255,255,255,0.01)' }}>
                        <td style={{ padding:'0.35rem 0.6rem' }}>
                          <div style={{ width:22, height:22, borderRadius:'50%', background:'var(--surface-3)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight: 600, fontSize:'0.6rem', color:'var(--text-muted)' }}>{i+1}</div>
                        </td>
                        <td style={{ padding:'0.35rem 0.6rem', whiteSpace:'nowrap' }}>
                          <div style={{ fontWeight:isMoonHere||isActive?700:500, color: isMoonHere ? 'var(--text-gold)' : isActive ? '#a78bfa' : 'var(--text-primary)', fontSize:'0.72rem' }}>
                            {nakName}
                            {isMoonHere && <span style={{ marginLeft:'0.35rem', fontSize:'0.52rem', background:'var(--gold)', color:'#000', borderRadius:3, padding:'0 4px', fontWeight: 600 }}>{u('moonTag')}</span>}
                            {isActive && !isMoonHere && <span style={{ marginLeft:'0.35rem', fontSize:'0.52rem', background:'rgba(139,92,246,0.25)', color:'#a78bfa', borderRadius:3, padding:'0 4px', fontWeight: 600 }}>{planetHere?.id}</span>}
                          </div>
                        </td>
                        <td style={{ padding:'0.35rem 0.6rem' }}>
                          <span style={{ fontSize:'0.62rem', fontWeight: 600, padding:'1px 6px', borderRadius:8, background:`${dirInfo?.color ?? '#888'}15`, color:dirInfo?.color ?? '#888' }}>{dir}</span>
                        </td>
                        <td style={{ padding:'0.35rem 0.6rem' }}>
                          <div style={{ display:'flex', flexWrap:'wrap', gap:'0.25rem' }}>
                            {vedhaIdxs.map(vi => {
                              const vPlanetHere = transitRaw.find(g => !['Ur','Ne','Pl'].includes(g.id) && nakFromLon(g.lonSidereal) === vi)
                              return (
                                <span key={vi} style={{ fontSize:'0.6rem', padding:'1px 6px', borderRadius:8, background: vPlanetHere ? 'rgba(232,64,64,0.15)' : 'var(--surface-3)', color: vPlanetHere ? '#e84040' : 'var(--text-muted)', fontWeight: vPlanetHere ? 700 : 400, border: vPlanetHere ? '1px solid rgba(232,64,64,0.3)' : '1px solid transparent', whiteSpace:'nowrap' }}>
                                  {nakShort(vi)}{vPlanetHere ? ` (${vPlanetHere.id})` : ''}
                                </span>
                              )
                            })}
                            {vedhaIdxs.length === 0 && <span style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>{u('noPair')}</span>}
                          </div>
                        </td>
                        <td style={{ padding:'0.35rem 0.6rem' }}>
                          {isActive ? (
                            <span style={{ fontSize:'0.6rem', fontWeight: 600, color:'#a78bfa', padding:'1px 6px', borderRadius:8, background:'rgba(139,92,246,0.12)', border:'1px solid rgba(139,92,246,0.25)' }}>{u('active', { p: planetHere?.id ?? '' })}</span>
                          ) : (
                            <span style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>{u('clearStatus')}</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Classical explanation */}
            <div style={{ marginTop:'1.25rem', padding:'0.875rem 1rem', background:'rgba(139,92,246,0.05)', border:'1px solid rgba(139,92,246,0.18)', borderRadius:12, fontSize:'0.7rem', color:'var(--text-secondary)', lineHeight:1.65 }}>
              <strong style={{ color:'#a78bfa' }}>{u('aboutLabel')}</strong> {u('about')}
              <br/><br/>
              <strong style={{ color:'#a78bfa' }}>{u('howLabel')}</strong> {u('how')}
            </div>
          </div>
        )}
    </>
  )
}
