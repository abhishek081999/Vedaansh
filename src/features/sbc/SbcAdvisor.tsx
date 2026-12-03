'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { interactiveTransition } from '@/lib/ui/transitions'
import { type UseCaseVerdict } from '@/lib/engine/sbcUseCases'
import { fmtDate, VERDICT_META, VerdictBadge, ScoreRing } from './sbcShared'
import type { SbcPageState } from './useSbcPage'

/** Use-case advisor: search and category cards scored against current vedhas. */
export function SbcAdvisor({ s }: { s: SbcPageState }) {
  const { tu, hi, canUseSbc, transitDate, isMobile, advisorCat, setAdvisorCat, searchQuery, setSearchQuery, expandedUC, setExpandedUC, planetStatuses, categorySummaries, advisorResults, showAdvisorSection } = s
  return (
    <>
      {canUseSbc && showAdvisorSection && (
      <section style={{
        maxWidth: 1500, width: '100%', margin: '0 auto',
        paddingTop: 0,
        paddingRight: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
        paddingBottom: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
        paddingLeft: isMobile ? '1rem' : 'clamp(1rem,2.5vw,1.75rem)',
      }}>
        <div className="card" style={{ padding: '1.5rem', borderTop: '3px solid var(--gold-faint)' }}>

          {/* Section header */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span style={{ fontSize: '1.3rem' }}></span>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {tu('advisor')}
                </h2>
                <span style={{ fontSize: '0.62rem', padding: '2px 8px', borderRadius: 20, background: 'var(--gold-faint)', color: 'var(--text-gold)', fontWeight: 600 }}>
                  {tu('useCases')}
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {tu('advisorSub')}
              </p>
            </div>

            {/* Search */}
            <div style={{ position: 'relative', minWidth: 220 }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '0.85rem', pointerEvents: 'none' }}></span>
              <input
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setAdvisorCat('') }}
                placeholder={tu('search')}
                className="input"
                style={{ paddingLeft: '2rem', fontSize: '0.8rem', width: '100%' }}
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.9rem' }}>×</button>
              )}
            </div>
          </div>

          {/* Category tabs */}
          {!searchQuery && (
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              {categorySummaries.map(cs => {
                const isActive = advisorCat === cs.cat.id
                const color    = cs.cat.color
                const pct      = Math.round((cs.excellent + cs.good) / Math.max(1, cs.total) * 100)
                return (
                  <button
                    key={cs.cat.id}
                    onClick={() => { setAdvisorCat(cs.cat.id); setExpandedUC(null) }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.3rem',
                      padding: '0.35rem 0.75rem', borderRadius: 20, border: 'none', cursor: 'pointer',
                      background: isActive ? color : 'var(--surface-2)',
                      color: isActive ? '#fff' : 'var(--text-secondary)',
                      fontWeight: isActive ? 800 : 600, fontSize: '0.72rem',
                      transition: interactiveTransition('0.2s'),
                      outline: isActive ? `2px solid ${color}` : 'none',
                      outlineOffset: 2,
                      boxShadow: isActive ? `0 2px 12px ${color}40` : 'none',
                    }}
                  >
                    <span>{cs.cat.icon}</span>
                    <span>{cs.cat.label}</span>
                    <span style={{
                      fontSize: '0.58rem', fontWeight: 600,
                      padding: '1px 5px', borderRadius: 10,
                      background: isActive ? 'rgba(255,255,255,0.25)' : (pct >= 60 ? 'rgba(77,182,106,0.18)' : pct >= 35 ? 'rgba(201,168,76,0.18)' : 'rgba(232,64,64,0.18)'),
                      color: isActive ? '#fff' : (pct >= 60 ? '#4db66a' : pct >= 35 ? '#c9a84c' : '#e84040'),
                    }}>{pct}%</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Category summary strip */}
          {!searchQuery && (() => {
            const cs = categorySummaries.find(s => s.cat.id === advisorCat)
            if (!cs) return null
            const color = cs.cat.color
            return (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
                padding: '0.65rem 1rem', borderRadius: 12, marginBottom: '1.1rem',
                background: `${color}10`, border: `1px solid ${color}30`,
              }}>
                <span style={{ fontSize: '1.4rem' }}>{cs.cat.icon}</span>
                <span style={{ fontWeight: 600, fontSize: '0.9rem', color }}>{cs.cat.label}</span>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                  <span><b style={{ color: '#4db66a' }}>{cs.excellent}</b> {tu('countExcellent')}</span>
                  <span><b style={{ color: '#a3c65a' }}>{cs.good}</b> {tu('countGood')}</span>
                  <span><b style={{ color: '#e84040' }}>{cs.avoid}</b> {tu('countAvoid')}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{tu('ofTotal', { n: cs.total })}</span>
                </div>
                <div style={{ marginLeft: 'auto', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  {tu('avgScore')} <b style={{ color }}>{cs.score}</b>/100
                </div>
              </div>
            )
          })()}

          {/* No transit data fallback */}
          {!planetStatuses.size && (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {tu('advisorLoading')}
            </div>
          )}

          {/* Use-case cards grid */}
          {planetStatuses.size > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(auto-fill, minmax(${isMobile ? 280 : 320}px, 1fr))`,
              gap: '0.75rem',
            }}>
              {advisorResults.map(r => {
                const vm        = VERDICT_META[r.verdict]
                const isExpanded = expandedUC === r.id

                return (
                  <div
                    key={r.id}
                    onClick={() => setExpandedUC(isExpanded ? null : r.id)}
                    style={{
                      padding: '0.875rem', borderRadius: 14, cursor: 'pointer',
                      background: 'var(--surface-1)', border: `1px solid ${vm.color}30`,
                      transition: interactiveTransition('0.2s'),
                      boxShadow: isExpanded ? `0 4px 20px ${vm.color}30` : 'none',
                    }}
                  >
                    {/* Card header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <ScoreRing score={r.score} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: 3 }}>
                          {r.label}
                        </div>
                        <VerdictBadge verdict={r.verdict} />
                      </div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'none' }}>▾</span>
                    </div>

                    {/* Positive / negative count pills */}
                    <div style={{ display: 'flex', gap: 6, marginTop: '0.55rem' }}>
                      {r.positiveCount > 0 && (
                        <span style={{ fontSize: '0.6rem', padding: '1px 7px', borderRadius: 10, background: 'rgba(77,182,106,0.14)', color: '#4db66a', fontWeight: 600 }}>
                          {tu('supportive', { n: r.positiveCount })}
                        </span>
                      )}
                      {r.afflictedCount > 0 && (
                        <span style={{ fontSize: '0.6rem', padding: '1px 7px', borderRadius: 10, background: 'rgba(232,64,64,0.14)', color: '#e84040', fontWeight: 600 }}>
                          {tu('afflicted', { n: r.afflictedCount })}
                        </span>
                      )}
                    </div>

                    {/* Classical note */}
                    {r.note && (
                      <div style={{ marginTop: '0.4rem', fontSize: '0.62rem', color: 'var(--text-muted)', fontStyle: 'normal', lineHeight: 1.4 }}>
                        {r.note}
                      </div>
                    )}

                    {/* Expanded: detailed reasons */}
                    {isExpanded && (
                      <div style={{
                        marginTop: '0.75rem', padding: '0.75rem', borderRadius: 10,
                        background: 'var(--surface-2)', border: `1px solid ${vm.color}20`,
                      }}>
                        <div style={{ fontWeight: 600, fontSize: '0.7rem', color: vm.color, marginBottom: '0.5rem', letterSpacing: 0 }}>
                          {tu('planetaryAnalysis')}
                        </div>
                        {r.reasons.map((reason, i) => (
                          <div key={i} style={{
                            display: 'flex', gap: '0.4rem', fontSize: '0.68rem',
                            color: reason.startsWith('✓') ? '#4db66a' : reason.startsWith('✗') ? '#e84040' : '#FF8C00',
                            lineHeight: 1.4, marginBottom: 3,
                          }}>
                            <span style={{ flexShrink: 0 }}>{reason.slice(0, 1)}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{reason.slice(2)}</span>
                          </div>
                        ))}
                        <div style={{
                          marginTop: '0.65rem', paddingTop: '0.5rem',
                          borderTop: '1px solid var(--border-soft)',
                          fontSize: '0.62rem', color: 'var(--text-muted)', lineHeight: 1.45,
                        }}>
                          <b style={{ color: 'var(--text-secondary)' }}>{tu('classicalRule')}</b> {r.note}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Search results info */}
          {searchQuery && advisorResults.length > 0 && (
            <div style={{ marginTop: '1rem', fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              {tu('results', { n: advisorResults.length })} &quot;<b style={{ color: 'var(--text-primary)' }}>{searchQuery}</b>&quot;
            </div>
          )}
          {searchQuery && advisorResults.length === 0 && (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              {tu('noResults', { q: searchQuery })}
            </div>
          )}

          {/* Footer legend */}
          <div style={{
            display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '1.25rem',
            paddingTop: '1rem', borderTop: '1px solid var(--border-soft)',
            fontSize: '0.65rem', color: 'var(--text-muted)', alignItems: 'center',
          }}>
            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{tu('verdictKey')}</span>
            {(Object.entries(VERDICT_META) as [UseCaseVerdict, typeof VERDICT_META[UseCaseVerdict]][]).map(([k, v]) => (
              <span key={k} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: v.color, display: 'inline-block' }} />
                <span style={{ color: v.color, fontWeight: 600 }}>{tu(`verdict.${k}`)}</span>
              </span>
            ))}
            <span style={{ marginLeft: 'auto', fontStyle: 'normal' }}>{tu('basedOn', { date: fmtDate(transitDate, hi) })}</span>
          </div>
        </div>
      </section>
      )}
    </>
  )
}
