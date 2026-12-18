'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import { SectionTitle, OkBadge } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'

/** Five-fold tab: Pancha Shuddhi checks for the transit date. */
export function SbcAdvFiveFoldTab({ s }: { s: SbcAdvancedState }) {
  const { isMobile, u, activeTab, ff } = s
  return (
    <>
      {activeTab === 'fivefold' && (
          <div>
            <SectionTitle icon="" title={u('ffTitle')} sub={u('ffSub')} />

            {/* Overall score */}
            <div style={{ padding:'1rem 1.25rem', background: ff.score >= 4 ? 'rgba(77,182,106,0.08)' : ff.score >= 3 ? 'rgba(201,168,76,0.08)' : 'rgba(232,64,64,0.07)', border:`2px solid ${ff.score >= 4 ? '#4db66a' : ff.score >= 3 ? '#c9a84c' : '#e84040'}35`, borderRadius:14, marginBottom:'1.25rem', display:'flex', alignItems:'center', gap:'1.25rem', flexWrap:'wrap' }}>
              <div style={{ textAlign:'center' }}>
                <div style={{ fontSize:'2.5rem', fontWeight: 600, color: ff.score >= 4 ? '#4db66a' : ff.score >= 3 ? '#c9a84c' : '#e84040' }}>{ff.score}/5</div>
                <div style={{ fontSize:'var(--text-3xs)', color:'var(--text-muted)', textTransform: 'none' }}>{u('ffScore')}</div>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize:'var(--text-base)', color: ff.score >= 4 ? '#4db66a' : ff.score >= 3 ? '#c9a84c' : '#e84040', marginBottom:'0.25rem' }}>
                  {u(ff.score >= 5 ? 'ff5' : ff.score >= 4 ? 'ff4' : ff.score >= 3 ? 'ff3' : ff.score >= 2 ? 'ff2' : 'ff1')}
                </div>
                <div style={{ fontSize:'var(--text-xs)', color:'var(--text-muted)' }}>
                  {u(ff.score >= 4 ? 'ffd4' : ff.score >= 3 ? 'ffd3' : ff.score >= 2 ? 'ffd2' : 'ffd1')}
                </div>
              </div>
            </div>

            {/* 5 fold items */}
            <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(5, 1fr)', gap:'0.75rem', marginBottom:'1.5rem' }}>
              {[
                { key:'nakshatra', num:1, label:u('fNak'),   icon:'', desc:u('fNakD'),   data:ff.nakshatra },
                { key:'tithi',     num:2, label:u('fTithi'), icon:'', desc:u('fTithiD'), data:ff.tithi     },
                { key:'vara',      num:3, label:u('fVara'),  icon:'', desc:u('fVaraD'),  data:ff.vara      },
                { key:'rashi',     num:4, label:u('fRashi'), icon:'♈', desc:u('fRashiD'), data:ff.rashi     },
                { key:'graha',     num:5, label:u('fGraha'), icon:'', desc:u('fGrahaD'), data:ff.graha     },
              ].map(item => (
                <div key={item.key} style={{ background:`${item.data.ok ? '#4db66a' : '#e84040'}08`, border:`1.5px solid ${item.data.ok ? '#4db66a' : '#e84040'}30`, borderRadius:12, padding:'0.875rem', textAlign:'center' }}>
                  <div style={{ fontSize:'var(--text-3xs)', fontWeight: 600, color: item.data.ok ? '#4db66a' : '#e84040', textTransform: 'none', marginBottom:'0.4rem', letterSpacing: 0 }}>{u('fold', { n: item.num })}</div>
                  {item.icon && <div style={{ fontSize:'var(--text-2xl)', marginBottom:'0.4rem' }}>{item.icon}</div>}
                  <div style={{ fontWeight: 600, fontSize:'var(--text-xs)', color:'var(--text-primary)', marginBottom:'0.35rem' }}>{item.label}</div>
                  <OkBadge ok={item.data.ok} />
                  <div style={{ fontSize:'var(--text-3xs)', color:'var(--text-muted)', marginTop:'0.5rem', lineHeight:1.4 }}>{item.data.detail}</div>
                </div>
              ))}
            </div>

            {/* Classical explanation */}
            <div style={{ padding:'1rem', background:'rgba(201,168,76,0.05)', border:'1px solid rgba(201,168,76,0.18)', borderRadius:12 }}>
              <div style={{ fontWeight: 600, fontSize:'var(--text-xs)', color:'var(--text-gold)', marginBottom:'0.75rem' }}>{u('rulesTitle')}</div>
              <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap:'0.75rem', fontSize:'var(--text-2xs)', color:'var(--text-secondary)', lineHeight:1.6 }}>
                <div>
                  <strong style={{ color:'var(--text-primary)' }}>1. {u('fNak')}</strong><br/>
                  {u('rule1')}
                </div>
                <div>
                  <strong style={{ color:'var(--text-primary)' }}>2. {u('fTithi')}</strong><br/>
                  {u('rule2')}
                </div>
                <div>
                  <strong style={{ color:'var(--text-primary)' }}>3. {u('fVara')}</strong><br/>
                  {u('rule3')}
                </div>
                <div>
                  <strong style={{ color:'var(--text-primary)' }}>4. {u('fRashi')}</strong><br/>
                  {u('rule4')}
                </div>
                <div style={{ gridColumn: isMobile ? 'auto' : 'span 2' }}>
                  <strong style={{ color:'var(--text-primary)' }}>5. {u('fGraha')}</strong><br/>
                  {u('rule5')} {u('rule5b')}
                </div>
              </div>
            </div>
          </div>
        )}
    </>
  )
}
