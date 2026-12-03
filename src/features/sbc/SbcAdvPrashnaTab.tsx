'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import { analyzeDirection } from './sbcAdvancedAnalysis'
import { SectionTitle } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'

/** Prashna tab: question category picker and the directional verdict. */
export function SbcAdvPrashnaTab({ s }: { s: SbcAdvancedState }) {
  const { isMobile, u, hi, DIRECTIONS, PRASHNA_CATEGORIES, activeTab, prashnaQuery, setPrashnaQuery, dirMap, pResult } = s
  return (
    <>
      {activeTab === 'prashna' && (
          <div>
            <SectionTitle icon="" title={u('prashnaTitle')} sub={u('prashnaSub')} />

            <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:'1.5rem' }}>

              {/* Question selector */}
              <div>
                <div style={{ fontWeight: 600, fontSize:'0.78rem', color:'var(--text-primary)', marginBottom:'0.75rem' }}>{u('selectQ')}</div>
                <div style={{ display:'flex', flexDirection:'column', gap:'0.4rem', marginBottom:'1rem' }}>
                  {PRASHNA_CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setPrashnaQuery(cat.id)}
                      style={{
                        display:'flex', alignItems:'center', gap:'0.6rem', padding:'0.65rem 0.875rem', borderRadius:10,
                        border:`1.5px solid ${prashnaQuery === cat.id ? '#a78bfa' : 'var(--border-soft)'}`,
                        background: prashnaQuery === cat.id ? 'rgba(139,92,246,0.1)' : 'var(--surface-2)',
                        cursor:'pointer', textAlign:'left',
                      }}
                    >
                      {cat.icon && <span style={{ fontSize:'1rem', flexShrink:0 }}>{cat.icon}</span>}
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight: 600, fontSize:'0.75rem', color: prashnaQuery === cat.id ? '#a78bfa' : 'var(--text-primary)' }}>{cat.label}</div>
                        <div style={{ fontSize:'0.6rem', color:'var(--text-muted)' }}>{cat.description}</div>
                      </div>
                      {prashnaQuery === cat.id && <span style={{ color:'#a78bfa', fontSize:'0.8rem' }}>✓</span>}
                    </button>
                  ))}
                </div>

                {/* Current moment info */}
                <div style={{ padding:'0.75rem', background:'rgba(201,168,76,0.06)', border:'1px solid rgba(201,168,76,0.2)', borderRadius:10, fontSize:'0.68rem', color:'var(--text-muted)', lineHeight:1.5 }}>
                  <strong style={{ color:'var(--text-gold)' }}>{u('momentLabel')}</strong> {u('moment')}
                </div>
              </div>

              {/* Verdict */}
              <div>
                <div style={{ background:`${pResult.color}0a`, border:`2px solid ${pResult.color}35`, borderRadius:14, padding:'1.25rem', marginBottom:'1rem' }}>
                  <div style={{ textAlign:'center', marginBottom:'1rem' }}>
                    <div style={{ lineHeight: 0, marginBottom:'0.5rem' }}>
                      <span aria-hidden style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: pResult.color }} />
                    </div>
                    <div style={{ fontSize:'1.2rem', fontWeight: 600, color:pResult.color, lineHeight:1.3 }}>{pResult.verdict}</div>
                    <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', marginTop:'0.3rem' }}>{u('confidence')} <strong style={{ color:pResult.color }}>{pResult.confidence}%</strong></div>
                  </div>

                  {/* Confidence bar */}
                  <div style={{ height:8, background:'var(--surface-3)', borderRadius:8, overflow:'hidden', marginBottom:'0.875rem' }}>
                    <div style={{ height:'100%', width:`${pResult.confidence}%`, background:`linear-gradient(90deg, ${pResult.color}, ${pResult.color}88)`, borderRadius:8, transition:'width 0.6s ease' }} />
                  </div>

                  <div style={{ padding:'0.65rem 0.75rem', background:'var(--surface-2)', borderRadius:10, fontSize:'0.73rem', color:'var(--text-secondary)', lineHeight:1.55, fontStyle: 'normal' }}>
                    {pResult.recommendation}
                  </div>
                </div>

                {/* Factor breakdown */}
                <div style={{ fontWeight: 600, fontSize:'0.75rem', color:'var(--text-primary)', marginBottom:'0.5rem' }}>{u('factors')}</div>
                <div style={{ display:'flex', flexDirection:'column', gap:'0.4rem' }}>
                  {pResult.reasons.map((r, i) => (
                    <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:'0.5rem', padding:'0.5rem 0.65rem', borderRadius:8, background: r.positive ? 'rgba(77,182,106,0.07)' : 'rgba(232,64,64,0.07)', border:`1px solid ${r.positive ? 'rgba(77,182,106,0.2)' : 'rgba(232,64,64,0.2)'}` }}>
                      <span style={{ fontSize:'0.8rem', flexShrink:0 }}>{r.positive ? '↑' : '↓'}</span>
                      <span style={{ fontSize:'0.68rem', color: r.positive ? 'var(--teal)' : 'var(--rose)', lineHeight:1.4 }}>{r.text}</span>
                    </div>
                  ))}
                  {pResult.reasons.length === 0 && (
                    <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', fontStyle: 'normal' }}>{u('loadTransit')}</div>
                  )}
                </div>

                {/* Ideal directions for this query */}
                <div style={{ marginTop:'0.875rem', padding:'0.65rem 0.875rem', background:'rgba(139,92,246,0.06)', border:'1px solid rgba(139,92,246,0.18)', borderRadius:10 }}>
                  <div style={{ fontWeight: 600, fontSize:'0.68rem', color:'#a78bfa', marginBottom:'0.4rem' }}>{u('idealDirs')}</div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem' }}>
                    {(PRASHNA_CATEGORIES.find(c=>c.id===prashnaQuery)?.idealDir ?? []).map(d => {
                      const info = DIRECTIONS[d]
                      const dp   = dirMap[d]?.planets ?? []
                      const { color } = analyzeDirection(d, dp, hi)
                      return (
                        <div key={d} style={{ padding:'3px 10px', borderRadius:20, background:`${color}15`, border:`1px solid ${color}35`, fontSize:'0.68rem' }}>
                          <span style={{ fontWeight: 600, color }}>{d}</span>
                          <span style={{ color:'var(--text-muted)', marginLeft:'0.3rem' }}>{info?.name}</span>
                          {dp.length > 0 && <span style={{ marginLeft:'0.3rem', color }}>{dp.map(p=>p).join(',')}</span>}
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
