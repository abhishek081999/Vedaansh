'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { cn } from '@/lib/ui/cn'
import { type UseCaseVerdict } from '@/lib/engine/sbcUseCases'
import { fmtDate, VERDICT_META, VerdictBadge, ScoreRing } from './sbcShared'
import type { SbcPageState } from './useSbcPage'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import css from './SbcAdvisor.module.css'

const VERDICT_CLASS: Record<UseCaseVerdict, string> = {
  excellent: css.vExcellent,
  good: css.vGood,
  neutral: css.vNeutral,
  caution: css.vCaution,
  avoid: css.vAvoid,
}

/** Use-case advisor: search and category cards scored against current vedhas. */
export function SbcAdvisor({ s }: { s: SbcPageState }) {
  const { tu, hi, canUseSbc, userPlan, transitDate, isMobile, advisorCat, setAdvisorCat, searchQuery, setSearchQuery, expandedUC, setExpandedUC, planetStatuses, categorySummaries, advisorResults, showAdvisorSection } = s
  // Free: today's advisor, faded under a lock and cut short, so visitors see what Gold reads.
  if (!canUseSbc) {
    return (
      <PlanGate userPlan={userPlan} required="gold" featureName={tu('advisor')}>
        <div className={css.freePreview} inert>{section()}</div>
      </PlanGate>
    )
  }
  return <>{showAdvisorSection && section()}</>

  function section() {
    return (
      <section className={cn(css.section, isMobile && css.mobile)}>
        <div className={cn('card', css.card)}>

          {/* Section header */}
          <div className={css.header}>
            <div>
              <div className={css.titleRow}>
                <span className={css.titleIcon}></span>
                <h2 className={css.title}>
                  {tu('advisor')}
                </h2>
                <span className={css.pill}>
                  {tu('useCases')}
                </span>
              </div>
              <p className={css.sub}>
                {tu('advisorSub')}
              </p>
            </div>

            {/* Search */}
            <div className={css.search}>
              <span className={css.searchIcon}></span>
              <input
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setAdvisorCat('') }}
                placeholder={tu('search')}
                className={cn('input', css.input)}
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className={css.clear}>×</button>
              )}
            </div>
          </div>

          {/* Category tabs */}
          {!searchQuery && (
            <div className={css.cats}>
              {categorySummaries.map(cs => {
                const isActive = advisorCat === cs.cat.id
                const color    = cs.cat.color
                const pct      = Math.round((cs.excellent + cs.good) / Math.max(1, cs.total) * 100)
                return (
                  <button
                    key={cs.cat.id}
                    onClick={() => { setAdvisorCat(cs.cat.id); setExpandedUC(null) }}
                    className={cn(css.cat, isActive && css.catOn)}
                    // Category colour is engine data.
                    style={isActive ? { background: color, outline: `2px solid ${color}`, boxShadow: `0 2px 12px ${color}40` } : undefined}
                  >
                    <span>{cs.cat.icon}</span>
                    <span>{cs.cat.label}</span>
                    <span className={cn(css.pct, isActive ? css.pctOn : pct >= 60 ? css.pctHigh : pct >= 35 ? css.pctMid : css.pctLow)}>{pct}%</span>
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
              <div className={css.strip} style={{ background: `${color}10`, border: `1px solid ${color}30` }}>
                <span className={css.stripIcon}>{cs.cat.icon}</span>
                <span className={css.stripLabel} style={{ color }}>{cs.cat.label}</span>
                <div className={css.counts}>
                  <span><b className={css.excellent}>{cs.excellent}</b> {tu('countExcellent')}</span>
                  <span><b className={css.good}>{cs.good}</b> {tu('countGood')}</span>
                  <span><b className={css.avoid}>{cs.avoid}</b> {tu('countAvoid')}</span>
                  <span className={css.muted}>{tu('ofTotal', { n: cs.total })}</span>
                </div>
                <div className={css.avg}>
                  {tu('avgScore')} <b style={{ color }}>{cs.score}</b>/100
                </div>
              </div>
            )
          })()}

          {/* No transit data fallback */}
          {!planetStatuses.size && (
            <div className={css.loading}>
              {tu('advisorLoading')}
            </div>
          )}

          {/* Use-case cards grid */}
          {planetStatuses.size > 0 && (
            <div className={css.grid}>
              {advisorResults.map(r => {
                const isExpanded = expandedUC === r.id

                return (
                  <div
                    key={r.id}
                    onClick={() => setExpandedUC(isExpanded ? null : r.id)}
                    className={cn(css.useCase, VERDICT_CLASS[r.verdict], isExpanded && css.open)}
                  >
                    {/* Card header */}
                    <div className={css.ucHead}>
                      <ScoreRing score={r.score} />
                      <div className={css.ucBody}>
                        <div className={css.ucLabel}>
                          {r.label}
                        </div>
                        <VerdictBadge verdict={r.verdict} />
                      </div>
                      <span className={css.chevron}>▾</span>
                    </div>

                    {/* Positive / negative count pills */}
                    <div className={css.counters}>
                      {r.positiveCount > 0 && (
                        <span className={cn(css.counter, css.supportive)}>
                          {tu('supportive', { n: r.positiveCount })}
                        </span>
                      )}
                      {r.afflictedCount > 0 && (
                        <span className={cn(css.counter, css.afflicted)}>
                          {tu('afflicted', { n: r.afflictedCount })}
                        </span>
                      )}
                    </div>

                    {/* Classical note */}
                    {r.note && (
                      <div className={css.note}>
                        {r.note}
                      </div>
                    )}

                    {/* Expanded: detailed reasons */}
                    {isExpanded && (
                      <div className={css.details}>
                        <div className={css.detailsTitle}>
                          {tu('planetaryAnalysis')}
                        </div>
                        {r.reasons.map((reason, i) => (
                          <div key={i} className={cn(css.reason, reason.startsWith('✓') ? css.reasonPlus : reason.startsWith('✗') && css.reasonMinus)}>
                            <span className={css.reasonMark}>{reason.slice(0, 1)}</span>
                            <span className={css.secondary}>{reason.slice(2)}</span>
                          </div>
                        ))}
                        <div className={css.rule}>
                          <b className={css.secondary}>{tu('classicalRule')}</b> {r.note}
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
            <div className={css.results}>
              {tu('results', { n: advisorResults.length })} &quot;<b className={css.query}>{searchQuery}</b>&quot;
            </div>
          )}
          {searchQuery && advisorResults.length === 0 && (
            <div className={css.noResults}>
              {tu('noResults', { q: searchQuery })}
            </div>
          )}

          {/* Footer legend */}
          <div className={css.legend}>
            <span className={css.legendTitle}>{tu('verdictKey')}</span>
            {(Object.keys(VERDICT_META) as UseCaseVerdict[]).map((k) => (
              <span key={k} className={cn(css.legendItem, VERDICT_CLASS[k])}>
                <span className={css.dot} />
                <span className={css.legendLabel}>{tu(`verdict.${k}`)}</span>
              </span>
            ))}
            <span className={css.basedOn}>{tu('basedOn', { date: fmtDate(transitDate, hi) })}</span>
          </div>
        </div>
      </section>
    )
  }
}
