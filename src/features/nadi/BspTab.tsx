'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/nadi/BspTab.tsx
//  Bhrigu Saral Paddhati: the years in which each planet
//  activates a house. Shared by the Nadi workspace (year
//  timeline first) and the Houses panel (house map first).
//  All reading text comes from the engine in the active language.
// ─────────────────────────────────────────────────────────────
import React, { useMemo, useState } from 'react'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import {
  bspUiText,
  type BspActivation,
  type BspStatus,
  type BspTone,
} from '@/lib/engine/nadi/bsp'
import {
  BSP_EVENT_IDS,
  buildBspPredictionFromChart,
  bspEventLabel,
  bspFactorLabel,
  type BspConfidence,
  type BspConfidenceLevel,
  type BspEvent,
  type BspEventId,
  type BspFamilyRead,
  type BspFeedback,
  type BspOutcome,
  type BspPrediction,
  type BspRemedy,
  type BspTiming,
  type BspLifeProfile,
  type BspMarital,
  type BspPredictedYear,
  type BspWork,
} from '@/lib/engine/nadi/bspPredict'
import { fill } from '@/lib/engine/lang'
import { useLifetimeSlowSpans } from '@/lib/query/transit'
import { bspFeedbackKey, readBspFeedback, writeBspFeedback } from './bspFeedbackStore'
import { cn } from '@/lib/ui/cn'
import css from './BspTab.module.css'

type View = 'timeline' | 'houses' | 'method'
type Filter = 'all' | 'past' | 'ahead' | 'strong'

const TONE: Record<BspTone, string> = {
  supportive: css.toneGood,
  mixed: css.toneMixed,
  challenging: css.toneBad,
}

const LEVEL: Record<BspConfidenceLevel, string> = {
  high: css.levelHigh,
  medium: css.levelMedium,
  low: css.levelLow,
}

const STATUS: Record<BspStatus, string> = {
  past: css.statusPast,
  current: css.statusNow,
  future: css.statusAhead,
}

export function BspTab({ chart, initialView = 'timeline' }: { chart: ChartOutput; initialView?: 'timeline' | 'houses' }) {
  const { lang, hi, tag } = useLang()
  const ui = bspUiText(lang)
  const [now] = useState(() => new Date())
  const birthYear = Number(chart.meta.birthDate.slice(0, 4)) || null
  const transit = useLifetimeSlowSpans(birthYear)
  const [profile, setProfile] = useState<BspLifeProfile>({})
  const fbKey = bspFeedbackKey(chart.meta)
  const [fb, setFb] = useState(() => ({ key: fbKey, items: readBspFeedback(fbKey) }))
  if (fb.key !== fbKey) setFb({ key: fbKey, items: readBspFeedback(fbKey) })
  const feedback = fb.items
  const mark = (year: number, next: Omit<BspFeedback, 'year'> | null) => {
    const items = feedback.filter((f) => f.year !== year)
    if (next) items.push({ year, ...next })
    items.sort((a, b) => a.year - b.year)
    setFb({ key: fbKey, items })
    writeBspFeedback(fbKey, items)
  }
  const report = useMemo(
    () => buildBspPredictionFromChart(chart, { now, lang, transits: transit.spans ?? undefined, profile, feedback }),
    [chart, now, lang, transit.spans, profile, feedback],
  )
  const [view, setView] = useState<View>(initialView)
  const [filter, setFilter] = useState<Filter>('all')
  const [planet, setPlanet] = useState<GrahaId | null>(null)
  const [open, setOpen] = useState<number | null>(report.current?.year ?? report.next?.year ?? null)

  const gname = (id: GrahaId) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  const month = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString(tag, { month: 'short', year: 'numeric', timeZone: 'UTC' })
  const span = (y: BspPredictedYear) => `${month(y.start)} – ${month(y.end)}`

  const planets = useMemo(
    () => [...new Set(report.years.flatMap((y) => y.activations.map((a) => a.planet)))] as GrahaId[],
    [report],
  )
  const years = report.years.filter((y) => {
    if (filter === 'past' && y.status !== 'past') return false
    if (filter === 'ahead' && y.status === 'past') return false
    if (filter === 'strong' && y.confidence.level !== 'high') return false
    if (planet && !y.activations.some((a) => a.planet === planet)) return false
    return true
  })

  const jumpTo = (year: number) => {
    setView('timeline')
    setFilter('all')
    setPlanet(null)
    setOpen(year)
    requestAnimationFrame(() => document.getElementById(`bsp-year-${year}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  return (
    <div className={css.root}>
      <section className={css.hero}>
        <div className={css.heroText}>
          <h3 className={css.title}>{ui.title}</h3>
          <p className={css.subtitle}>{ui.subtitle}</p>
        </div>
        <div className={css.stats}>
          <Stat label={ui.running} value={String(report.currentYear)} hint={report.current ? ui.current : undefined} />
          <Stat
            label={ui.next}
            value={report.next ? `${ui.year} ${report.next.year}` : ui.none}
            hint={report.next ? month(report.next.start) : undefined}
            onClick={report.next ? () => jumpTo(report.next!.year) : undefined}
          />
          <Stat label={ui.hotHouses} value={report.hotHouses.join(' · ')} />
          <Stat
            label={ui.strongAhead}
            value={report.strongAhead.length ? report.strongAhead.slice(0, 4).join(' · ') : ui.none}
            onClick={report.strongAhead.length ? () => jumpTo(report.strongAhead[0]!) : undefined}
          />
        </div>
        {transit.loading && <p className={css.status}>{ui.transitLoading}</p>}
        {transit.failed && <p className={css.status}>{ui.transitFailed}</p>}
        <div className={css.keyRow}>
          <span className={css.keyLabel}>{ui.keyYears}</span>
          {report.keyYears.map((y) => {
            const yr = report.years.find((x) => x.year === y)!
            return (
              <button key={y} type="button" className={cn(css.yearChip, STATUS[yr.status])} onClick={() => jumpTo(y)}>
                {y}
              </button>
            )
          })}
        </div>
      </section>

      <Learning report={report} ui={ui} />

      <Situation profile={profile} onChange={setProfile} ui={ui} />

      <div className={css.toolbar}>
        <div className={css.seg} role="tablist" aria-label={ui.title}>
          {(['timeline', 'houses', 'method'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              className={cn(css.segBtn, view === v && css.segOn)}
              onClick={() => setView(v)}
            >
              {v === 'timeline' ? ui.viewTimeline : v === 'houses' ? ui.viewHouses : ui.viewMethod}
            </button>
          ))}
        </div>
        {view === 'timeline' && (
          <div className={css.filters}>
            {(['all', 'past', 'ahead', 'strong'] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                className={cn(css.pill, filter === f && css.pillOn)}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? ui.filterAll : f === 'past' ? ui.filterPast : f === 'ahead' ? ui.filterAhead : ui.filterStrong}
              </button>
            ))}
            <span className={css.sep} aria-hidden />
            {planets.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={planet === id}
                className={cn(css.pill, planet === id && css.pillOn)}
                onClick={() => setPlanet(planet === id ? null : id)}
              >
                {gname(id)}
              </button>
            ))}
          </div>
        )}
      </div>

      {view === 'timeline' && (
        <>
          <LifeStrip report={report} ui={ui} onPick={jumpTo} />
          <p className={css.portrait}>{ui.portrait}</p>
          <ol className={css.timeline}>
            {years.map((y) => (
              <li key={y.year} id={`bsp-year-${y.year}`} className={cn(css.yearCard, STATUS[y.status], TONE[y.tone])}>
                <button
                  type="button"
                  className={css.yearHead}
                  aria-expanded={open === y.year}
                  onClick={() => setOpen(open === y.year ? null : y.year)}
                >
                  <span className={css.yearNum}>{y.year}</span>
                  <span className={css.yearMeta}>
                    <span className={css.yearSpan}>{span(y)}</span>
                    <span className={css.badges}>
                      <span className={cn(css.badge, css.badgeStatus)}>{ui[y.status]}</span>
                      {y.key && <span className={cn(css.badge, css.badgeKey)}>{ui.key}</span>}
                      <span className={cn(css.badge, css.badgeTone)}>{ui[y.tone]}</span>
                      <span className={cn(css.badge, css.badgeLevel, LEVEL[y.confidence.level])}>
                        {ui.confidence}: {ui[y.confidence.level]} · {y.confidence.agree}/{y.confidence.checked}
                      </span>
                    </span>
                  </span>
                  <span className={css.yearPlanets}>
                    {y.activations
                      .filter((a, i, arr) => arr.findIndex((b) => b.planet === a.planet) === i)
                      .map((a) => (
                        <span key={a.planet} className={css.planetTag}>{gname(a.planet)}</span>
                      ))}
                    <span className={css.houseTags}>
                      {y.houses.map((h) => (
                        <span key={h} className={css.houseTag}>{h}</span>
                      ))}
                    </span>
                  </span>
                </button>
                <p className={css.summary}>{y.summary}</p>
                {y.status !== 'past' && y.timing.window && (
                  <p className={css.windowLine}>{y.timing.window.label}</p>
                )}
                {y.feedback && (
                  <p className={css.windowLine}>
                    {ui.didHappen} <b>{ui[OUTCOME_KEY[y.feedback.outcome]]}</b>
                  </p>
                )}
                {y.events.length > 0 && (
                  <div className={css.eventRow}>
                    {y.events.slice(0, 3).map((e) => (
                      <span key={e.id} className={cn(css.eventChip, e.caution && css.eventCaution)}>
                        {e.label} <b>{e.pct}%</b>
                      </span>
                    ))}
                  </div>
                )}
                {open === y.year && (
                  <div className={css.acts}>
                    <div className={css.predictGrid}>
                      <Checks confidence={y.confidence} ui={ui} lang={lang} />
                      <Events events={y.events} ui={ui} />
                      <Family reads={y.family} ui={ui} />
                      <Timing timing={y.timing} ui={ui} month={month} />
                      {y.remedies.length > 0 && <Remedies remedies={y.remedies} ui={ui} gname={gname} />}
                      {y.status === 'past' && (
                        <Feedback year={y} ui={ui} lang={lang} onMark={(v) => mark(y.year, v)} />
                      )}
                    </div>
                    {y.activations.map((a) => (
                      <Activation key={`${a.ruleId}-${a.house}-${a.weight}`} a={a} ui={ui} gname={gname} hi={hi} />
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </>
      )}

      {view === 'houses' && <HeatGrid report={report} ui={ui} onPick={jumpTo} gname={gname} />}

      {view === 'houses' && (
        <div className={css.houseGrid}>
          {report.houses.map((row) => (
            <article key={row.house} className={cn(css.houseCard, row.hits.length === 0 && css.houseQuiet)}>
              <div className={css.houseHead}>
                <span className={css.houseNum}>{row.house}</span>
                <span className={css.houseSign}>{hi ? RASHI_HI[row.sign] : RASHI_NAMES[row.sign]}</span>
                {row.next != null && (
                  <button type="button" className={css.nextBtn} onClick={() => jumpTo(row.next!)}>
                    {ui.nextAt} {row.next}
                  </button>
                )}
              </div>
              <p className={css.houseThemes}>{row.themes.join(' · ')}</p>
              {row.hits.length ? (
                <>
                  <div className={css.hitLabel}>{ui.opensAt}</div>
                  <div className={css.hits}>
                    {row.hits.map((h) => (
                      <button
                        key={`${h.year}-${h.planet}-${h.weight}`}
                        type="button"
                        title={`${gname(h.planet)} · ${ui[h.tone]}`}
                        className={cn(css.hit, STATUS[h.status], TONE[h.tone], h.weight !== 'full' && css.hitLight)}
                        onClick={() => jumpTo(h.year)}
                      >
                        <b>{h.year}</b> {gname(h.planet)}
                        {h.weight === 'quarter' ? ' ¼' : h.weight === 'sometimes' ? ' ?' : ''}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className={css.quiet}>{ui.noHits}</p>
              )}
            </article>
          ))}
        </div>
      )}

      {view === 'method' && (
        <section className={css.method}>
          <p className={css.note}>{report.note}</p>
          <ul className={css.methodList}>
            {report.method.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </section>
      )}

      <p className={css.source}>{ui.source}</p>
    </div>
  )
}

function Checks({ confidence, ui, lang }: { confidence: BspConfidence; ui: ReturnType<typeof bspUiText>; lang: 'en' | 'hi' }) {
  return (
    <section className={css.panel}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.checks}</span>
        <span className={cn(css.badge, css.badgeLevel, LEVEL[confidence.level])}>
          {fill(ui.agree, { agree: confidence.agree, checked: confidence.checked })}
        </span>
      </div>
      <div className={css.meter} aria-hidden>
        <span className={cn(css.meterFill, LEVEL[confidence.level])} style={{ width: `${confidence.score}%` }} />
      </div>
      <ul className={css.checkList}>
        {confidence.factors.map((f) => (
          <li key={f.id} className={cn(css.check, f.status === 'yes' ? css.checkYes : f.status === 'no' ? css.checkNo : css.checkUnknown)}>
            <span className={css.checkMark} aria-hidden>{f.status === 'yes' ? '✓' : f.status === 'no' ? '×' : '–'}</span>
            <span>
              <b className={css.checkName}>{bspFactorLabel(f.id, lang)}</b>
              <span className={css.checkNote}>{f.note}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Events({ events, ui }: { events: BspEvent[]; ui: ReturnType<typeof bspUiText> }) {
  return (
    <section className={css.panel}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.events}</span>
      </div>
      {events.length ? (
        <ul className={css.eventList}>
          {events.map((e) => (
            <li key={e.id} className={css.event}>
              <div className={css.eventHead}>
                <span className={css.eventName}>{e.label}</span>
                <span className={css.eventPct}>{e.pct}%</span>
              </div>
              <div className={css.meter} aria-hidden>
                <span className={cn(css.meterFill, e.caution ? css.levelLow : css.levelHigh)} style={{ width: `${e.pct}%` }} />
              </div>
              <ul className={css.reasons}>
                {e.reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
              {e.varga && (
                <p className={cn(css.subNote, e.varga.verdict === 'strong' ? css.levelHigh : e.varga.verdict === 'weak' ? css.levelLow : css.levelMedium)}>
                  <b className={css.subTag}>
                    {e.varga.verdict === 'strong' ? ui.vargaStrong : e.varga.verdict === 'weak' ? ui.vargaWeak : ui.vargaNeutral}
                  </b>
                  {e.varga.note}
                </p>
              )}
              {e.adjusted.map((n) => (
                <p key={n} className={cn(css.subNote, css.levelMedium)}>
                  <b className={css.subTag}>{ui.adjusted}</b>
                  {n}
                </p>
              ))}
            </li>
          ))}
        </ul>
      ) : (
        <p className={css.quiet}>{ui.noEvents}</p>
      )}
      <p className={css.eventsNote}>{ui.eventsNote}</p>
    </section>
  )
}

const OUTCOME_KEY: Record<BspOutcome, 'outcomeYes' | 'outcomePartly' | 'outcomeNo'> = {
  yes: 'outcomeYes', partly: 'outcomePartly', no: 'outcomeNo',
}

type Ui = ReturnType<typeof bspUiText>

function Learning({ report, ui }: { report: BspPrediction; ui: Ui }) {
  const cal = report.calibration
  return (
    <section className={css.situation}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.learning}</span>
        {cal && <span className={cn(css.badge, css.badgeLevel, css.levelHigh)}>{cal.hitRate}%</span>}
      </div>
      <p className={css.subNote}>{cal ? cal.note : ui.learningEmpty}</p>
      {cal && cal.byPlanet.length > 0 && (
        <div className={css.eventRow}>
          {cal.byPlanet.map((p) => (
            <span key={p.planet} className={cn(css.eventChip, p.factor >= 1.1 ? css.levelHigh : p.factor <= 0.85 ? css.levelLow : css.levelMedium, css.factorChip)}>
              {p.planet} {p.hits}/{p.total} <b>×{p.factor}</b>
            </span>
          ))}
        </div>
      )}
      {report.lagnaHint && (
        <p className={cn(css.subNote, css.levelMedium)}>
          <b className={css.subTag}>{ui.lagnaCheck}</b>
          {report.lagnaHint}
        </p>
      )}
    </section>
  )
}

function LifeStrip({ report, ui, onPick }: { report: BspPrediction; ui: Ui; onPick: (y: number) => void }) {
  const max = Math.max(75, report.currentYear + 5)
  const pos = (age: number) => `${((age - 1) / (max - 1)) * 100}%`
  return (
    <section className={css.strip} aria-label={ui.lifeStrip}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.lifeStrip}</span>
      </div>
      <div className={css.stripTrack}>
        <span className={css.stripPast} style={{ width: pos(Math.min(report.currentYear, max)) }} aria-hidden />
        {report.years.map((y) => {
          const top = y.events[0]
          return (
            <button
              key={y.year}
              type="button"
              className={cn(css.stripDot, LEVEL[y.confidence.level], y.key && css.stripKey)}
              style={{ left: pos(y.year) }}
              title={`${y.year}${top ? ` · ${top.label} ${top.pct}%` : ''} · ${ui.confidence}: ${ui[y.confidence.level]}`}
              onClick={() => onPick(y.year)}
            >
              <span className={css.stripLabel}>{y.year}</span>
            </button>
          )
        })}
        <span className={css.stripNow} style={{ left: pos(Math.min(report.currentYear, max)) }} aria-hidden />
      </div>
      <div className={css.stripScale} aria-hidden>
        {[1, 20, 40, 60].filter((a) => a <= max).map((a) => (
          <span key={a} style={{ left: pos(a) }}>{a}</span>
        ))}
      </div>
    </section>
  )
}

function HeatGrid({ report, ui, onPick, gname }: { report: BspPrediction; ui: Ui; onPick: (y: number) => void; gname: (id: GrahaId) => string }) {
  return (
    <section className={css.heat} aria-label={ui.heatTitle}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.heatTitle}</span>
      </div>
      <div className={css.heatScroll}>
        <table className={css.heatTable}>
          <thead>
            <tr>
              <th scope="col">{ui.house}</th>
              {report.years.map((y) => (
                <th key={y.year} scope="col" className={cn(STATUS[y.status])}>
                  <button type="button" className={css.heatYear} onClick={() => onPick(y.year)}>{y.year}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
              <tr key={h}>
                <th scope="row">{h}</th>
                {report.years.map((y) => {
                  const hits = y.activations.filter((a) => a.house === h)
                  if (!hits.length) return <td key={y.year} />
                  const a = hits[0]!
                  return (
                    <td
                      key={y.year}
                      className={cn(css.heatCell, TONE[a.tone], a.weight !== 'full' && css.heatLight)}
                      title={hits.map((x) => `${gname(x.planet)} · ${ui[x.tone]}`).join(', ')}
                    >
                      {hits.map((x) => x.planet).join(' ')}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Timing({ timing, ui, month }: { timing: BspTiming; ui: Ui; month: (iso: string) => string }) {
  const max = Math.max(1, ...timing.months.map((m) => m.score))
  return (
    <section className={css.panel}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.timing}</span>
      </div>
      <div className={css.bars}>
        {timing.months.map((m) => {
          const inWindow = timing.window && m.start >= timing.window.from && m.start < timing.window.to
          return (
            <div key={m.start} className={css.barCol} title={`${month(m.start)}${m.notes.length ? ` · ${m.notes.join(', ')}` : ''}`}>
              <span className={cn(css.bar, inWindow && css.barOn)} style={{ height: `${Math.max(4, (m.score / max) * 100)}%` }} />
              <span className={css.barLabel}>{month(m.start).slice(0, 3)}</span>
            </div>
          )
        })}
      </div>
      <p className={css.subNote}>{timing.window ? timing.window.label : ui.timingNone}</p>
    </section>
  )
}

function Remedies({ remedies, ui, gname }: { remedies: BspRemedy[]; ui: Ui; gname: (id: GrahaId) => string }) {
  return (
    <section className={css.panel}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.remedies}</span>
      </div>
      <ul className={css.eventList}>
        {remedies.map((r) => (
          <li key={r.planet} className={css.event}>
            <span className={css.eventName}>{gname(r.planet)}</span>
            <ul className={css.reasons}>
              {r.lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Feedback({ year, ui, lang, onMark }: { year: BspPredictedYear; ui: Ui; lang: 'en' | 'hi'; onMark: (v: Omit<BspFeedback, 'year'> | null) => void }) {
  const cur = year.feedback
  return (
    <section className={css.panel}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.didHappen}</span>
        {cur && (
          <button type="button" className={css.pill} onClick={() => onMark(null)}>{ui.clear}</button>
        )}
      </div>
      <div className={css.filters}>
        {(['yes', 'partly', 'no'] as const).map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={cur?.outcome === o}
            className={cn(css.pill, cur?.outcome === o && css.pillOn)}
            onClick={() => onMark({ outcome: o, event: cur?.event ?? year.events[0]?.id ?? null })}
          >
            {ui[OUTCOME_KEY[o]]}
          </button>
        ))}
      </div>
      {cur && cur.outcome !== 'no' && (
        <label className={cn(css.field, css.fieldTop)}>
          <span>{ui.whatHappened}</span>
          <select
            value={cur.event ?? ''}
            onChange={(e) => onMark({ outcome: cur.outcome, event: (e.target.value || null) as BspEventId | null })}
          >
            <option value="">{ui.anyEvent}</option>
            {BSP_EVENT_IDS.map((id) => (
              <option key={id} value={id}>{bspEventLabel(id, lang)}</option>
            ))}
          </select>
        </label>
      )}
    </section>
  )
}

function Situation({
  profile,
  onChange,
  ui,
}: {
  profile: BspLifeProfile
  onChange: (p: BspLifeProfile) => void
  ui: ReturnType<typeof bspUiText>
}) {
  const works: BspWork[] = ['student', 'employed', 'business', 'homemaker', 'retired']
  return (
    <section className={css.situation}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.situation}</span>
        <span className={css.status}>{ui.situationHint}</span>
      </div>
      <div className={css.situationRow}>
        <label className={css.field}>
          <span>{ui.marital}</span>
          <select
            value={profile.marital ?? ''}
            onChange={(e) => onChange({ ...profile, marital: (e.target.value || null) as BspMarital | null })}
          >
            <option value="">{ui.notSet}</option>
            <option value="single">{ui.single}</option>
            <option value="married">{ui.married}</option>
          </select>
        </label>
        <label className={css.field}>
          <span>{ui.children}</span>
          <select
            value={profile.children == null ? '' : String(profile.children)}
            onChange={(e) => onChange({ ...profile, children: e.target.value === '' ? null : Number(e.target.value) })}
          >
            <option value="">{ui.notSet}</option>
            <option value="0">0</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">{ui.threePlus}</option>
          </select>
        </label>
        <label className={css.field}>
          <span>{ui.work}</span>
          <select
            value={profile.work ?? ''}
            onChange={(e) => onChange({ ...profile, work: (e.target.value || null) as BspWork | null })}
          >
            <option value="">{ui.notSet}</option>
            {works.map((w) => <option key={w} value={w}>{ui[w]}</option>)}
          </select>
        </label>
      </div>
    </section>
  )
}

function Family({ reads, ui }: { reads: BspFamilyRead[]; ui: ReturnType<typeof bspUiText> }) {
  return (
    <section className={css.panel}>
      <div className={css.panelHead}>
        <span className={css.panelTitle}>{ui.family}</span>
      </div>
      {reads.length ? (
        <ul className={css.eventList}>
          {reads.map((r) => (
            <li key={r.relative} className={css.event}>
              <div className={css.eventHead}>
                <span className={css.eventName}>{r.label}</span>
                <span className={cn(css.badge, css.badgeLevel, r.caution ? css.levelLow : css.levelHigh)}>
                  {ui.house} {r.house}
                </span>
              </div>
              <ul className={css.reasons}>
                {r.lines.map((l) => <li key={l}>{l}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className={css.quiet}>{ui.familyNone}</p>
      )}
    </section>
  )
}

function Stat({ label, value, hint, onClick }: { label: string; value: string; hint?: string; onClick?: () => void }) {
  const body = (
    <>
      <span className={css.statLabel}>{label}</span>
      <span className={css.statValue}>{value}</span>
      {hint ? <span className={css.statHint}>{hint}</span> : null}
    </>
  )
  return onClick ? (
    <button type="button" className={cn(css.stat, css.statBtn)} onClick={onClick}>{body}</button>
  ) : (
    <div className={css.stat}>{body}</div>
  )
}

function Activation({
  a,
  ui,
  gname,
  hi,
}: {
  a: BspActivation
  ui: ReturnType<typeof bspUiText>
  gname: (id: GrahaId) => string
  hi: boolean
}) {
  return (
    <div className={cn(css.act, TONE[a.tone], a.weight !== 'full' && css.actLight)}>
      <div className={css.actHead}>
        <span className={css.actPlanet}>{gname(a.planet)}</span>
        <span className={css.actArrow} aria-hidden>→</span>
        <span className={css.actHouse}>
          {ui.house} {a.house} · {hi ? RASHI_HI[a.sign] : RASHI_NAMES[a.sign]}
        </span>
        <span className={cn(css.badge, css.badgeTone)}>{ui[a.tone]}</span>
      </div>
      <p className={css.headline}>{a.headline}</p>
      <div className={css.chips}>
        <span className={css.chip}>{ui.rule}: {a.rule}</span>
        <span className={css.chip}>
          {ui.bspNo} {a.bspNo ?? `(${ui.privately})`}
        </span>
        {a.lordOf.length > 0 && <span className={css.chip}>{ui.lordOf} {a.lordOf.join(', ')}</span>}
        {a.karaka && <span className={css.chip}>{ui.karaka}: {a.karaka}</span>}
        {a.retro && <span className={cn(css.chip, css.chipWarn)}>{ui.retro}</span>}
        {a.occupants.length > 0 && <span className={css.chip}>{ui.occupants}: {a.occupants.map(gname).join(', ')}</span>}
        {a.aspectedBy.length > 0 && <span className={css.chip}>{ui.aspects}: {a.aspectedBy.map(gname).join(', ')}</span>}
        {a.arudhas.length > 0 && <span className={css.chip}>{ui.arudha}: {a.arudhas.join(', ')}</span>}
      </div>
      <ul className={css.lines}>
        {a.lines.map((l) => <li key={l}>{l}</li>)}
      </ul>
    </div>
  )
}
