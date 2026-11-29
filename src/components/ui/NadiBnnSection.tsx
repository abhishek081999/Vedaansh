'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/ui/NadiBnnSection.tsx
//  Bhrigu Nandi Nadi tab: directions, strength, karakas,
//  exchanges and the degree-exact progressions.
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { DEFAULT_AYANAMSHA, GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import {
  bnnDirectionLabel,
  readBnnFromChart,
  type BnnGraha,
  type BnnPeriod,
  type BnnProgressionTrack,
  type BnnRuleOptions,
  type BnnTone,
} from '@/lib/engine/nadi/bnn'
import {
  readBnnSigns,
  readBnnTopics,
  readBnnTransits,
  type BnnTopicReading,
  type BnnTransitRow,
} from '@/lib/engine/nadi/bnnAdvanced'
import { Reference, Verdict } from '@/components/ui/nadiFindings'
import shared from './NadiHousesSection.module.css'
import styles from './NadiBnnSection.module.css'

const TONE: Record<BnnTone, string> = {
  good: shared.toneSupport ?? '',
  hard: shared.toneCaution ?? '',
  mixed: shared.tonePlain ?? '',
}

const STRENGTH_CLASS = { strong: styles.badgeGood, weak: styles.badgeHard, mixed: styles.badgeMixed }

export type BnnView = 'overview' | 'topics' | 'directions' | 'strength' | 'karakas' | 'exchanges' | 'progressions' | 'years' | 'transits' | 'signs'

export function NadiBnnSection({
  chart,
  view = 'overview',
  onView,
  rules = {},
  onRules,
}: {
  chart: ChartOutput
  view?: BnnView
  onView?: (view: BnnView) => void
  rules?: BnnRuleOptions
  onRules?: (rules: BnnRuleOptions) => void
}) {
  const tv = useTranslations('nadi.bnn.views')
  const t = useTranslations('nadi.bnn')
  const { hi, lang } = useLang()
  const reading = useMemo(() => readBnnFromChart(chart, lang, undefined, rules), [chart, lang, rules])
  const topics = useMemo(() => readBnnTopics(reading, { gender: chart.meta.gender, lang }), [reading, chart.meta.gender, lang])
  const signs = useMemo(() => readBnnSigns(reading, lang), [reading, lang])
  const gName = (id: BnnGraha) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  const sName = (s: Rashi) => (hi ? RASHI_HI[s] : RASHI_NAMES[s])
  const list = (ids: readonly BnnGraha[]) => (ids.length ? ids.map(gName).join(', ') : t('none'))
  const deg = (id: BnnGraha) => chart.grahas.find((g) => g.id === id)?.degree
  const nowMajor = (id: 'Ju' | 'Sa' | 'Ra') => reading.progressions.find((tr) => tr.planet === id)?.majors.find((m) => m.now)
  const jumpNote = (id: Exclude<BnnView, 'overview'>): string => {
    if (id === 'directions') return reading.lines.map((l) => l.sequence.map(gName).join(' → ')).filter(Boolean).join(' · ') || t('empty')
    if (id === 'strength') {
      const strong = reading.planets.filter((p) => p.strength === 'strong').map((p) => p.id)
      const weak = reading.planets.filter((p) => p.strength === 'weak').map((p) => p.id)
      return `${t('strong')}: ${list(strong)} · ${t('weak')}: ${list(weak)}`
    }
    if (id === 'topics') {
      return topics.filter((tp) => tp.next).slice(0, 3).map((tp) => `${tp.title} ${tp.next!.fromAge}–${tp.next!.toAge}`).join(' · ') || t('none')
    }
    if (id === 'transits') return t('transitsJump')
    if (id === 'signs') return signs.planets.filter((r) => r.bodyAtRisk).map((r) => r.bodyAtRisk).slice(0, 3).join(' · ') || t('noBodyRisk')
    if (id === 'karakas') return reading.karakas.filter((k) => k.tone === 'hard').map((k) => k.title).join(', ') || t('noHardKaraka')
    if (id === 'exchanges') return t('exchangeCount', { real: reading.exchanges.filter((e) => e.kind === 'real').length, imaginary: reading.exchanges.filter((e) => e.kind === 'imaginary').length })
    if (id === 'progressions') {
      return (['Ju', 'Sa', 'Ra'] as const).map((pid) => {
        const m = nowMajor(pid)
        return m ? `${gName(pid)} ${sName(m.sign)}` : null
      }).filter(Boolean).join(' · ')
    }
    const y = reading.jupiterYears.find((m) => m.now)
    return y ? `${sName(y.sign)} · ${y.meets.length ? list(y.meets) : t('none')}` : t('none')
  }

  return (
    <div className={shared.stack}>
      <Verdict
        kicker={reading.currentAge != null ? `${t('kicker')} · ${t('ageNow', { age: Math.floor(reading.currentAge) })}` : t('kicker')}
        title={reading.verdict}
        note={reading.note}
      />

      {view === 'overview' ? (
        <section className="panel" aria-label={t('jump')}>
          <div className="panel-header"><span>{t('jump')}</span></div>
          <div className={styles.jumpGrid}>
            {(['topics', 'directions', 'strength', 'karakas', 'exchanges', 'progressions', 'years', 'transits', 'signs'] as const).map((id) => (
              <button key={id} type="button" className={styles.jump} onClick={() => onView?.(id)}>
                <b>{tv(id)}</b>
                <span>{jumpNote(id)}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {view === 'overview' ? (
        <section className="panel" aria-label={t('rules')}>
          <div className="panel-header"><span>{t('rules')}</span></div>
          <div className={styles.body}>
            <p className={styles.note}>{t('rulesNote')}</p>
            {(['cusp', 'adjacentRetro', 'fastPlanets'] as const).map((key) => (
              <label key={key} className={styles.rule}>
                <input
                  type="checkbox"
                  checked={Boolean(rules[key])}
                  onChange={(e) => onRules?.({ ...rules, [key]: e.target.checked })}
                />
                <span>
                  <b>{t(`rule_${key}`)}</b>
                  <small>{t(`rule_${key}Note`)}</small>
                </span>
              </label>
            ))}
          </div>
        </section>
      ) : null}

      {view === 'topics' ? <TopicBoard topics={topics} /> : null}
      {view === 'transits' ? <TransitBoard chart={chart} /> : null}
      {view === 'signs' ? (
        <>
          <section className="panel" aria-label={t('signHouses')}>
            <div className="panel-header"><span>{t('signHouses')}</span></div>
            <div className={styles.body}>
              <p className={styles.note}>{t('signHousesNote')}</p>
              <div className={shared.findings}>
                {signs.planets.map((row) => (
                  <article key={row.planet} className={`${shared.finding} ${row.bodyAtRisk ? TONE.hard : TONE.mixed}`}>
                    <p className={shared.findingTitle}>{gName(row.planet)} · {sName(row.sign)}</p>
                    <ul className={styles.bullets}>{row.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
                  </article>
                ))}
              </div>
            </div>
          </section>
          <section className="panel" aria-label={t('symbols')}>
            <div className="panel-header"><span>{t('symbols')}</span></div>
            <ul className={styles.bullets}>{signs.symbols.map((row) => <li key={row.sign}>{row.text}</li>)}</ul>
          </section>
          <section className="panel" aria-label={t('home')}>
            <div className="panel-header"><span>{t('home')}</span></div>
            <ul className={styles.bullets}>{signs.home.map((row) => <li key={row.direction}>{row.text}</li>)}</ul>
          </section>
        </>
      ) : null}

      {view === 'directions' ? (
      <section className="panel" aria-label={t('directions')}>
        <div className="panel-header"><span>{t('directions')}</span></div>
        <div className={styles.body}>
          <p className={styles.note}>{t('directionsNote')}</p>
          <div className={styles.compass}>
            {reading.directions.map((dir) => (
              <article key={dir.id} className={`${styles.dir} ${styles[`dir_${dir.id}`] ?? ''}`}>
                <header className={styles.dirHead}>
                  <b>{bnnDirectionLabel(dir.id, lang)}</b>
                  <span>{t('facing', { dir: bnnDirectionLabel(dir.facing, lang) })}</span>
                </header>
                <p className={styles.dirSigns}>{dir.signs.map(sName).join(' · ')}</p>
                {dir.planets.length ? (
                  <ul className={styles.chips}>
                    {dir.planets.map((id) => {
                      const g = chart.grahas.find((x) => x.id === id)
                      return (
                        <li key={id} className={styles.chip}>
                          <span>{gName(id)}</span>
                          <small>{g ? `${Math.floor(g.degree)}°` : ''}{g?.isRetro && id !== 'Ra' && id !== 'Ke' ? ` ${t('retro')}` : ''}</small>
                        </li>
                      )
                    })}
                  </ul>
                ) : <p className={styles.muted}>{t('empty')}</p>}
              </article>
            ))}
          </div>
          <div className={styles.lineList}>
            {reading.lines.map((line) => <p key={line.id} className={styles.line}>{line.text}</p>)}
          </div>
        </div>
      </section>
      ) : null}

      {view === 'overview' ? (
      <div className={styles.twoUp}>
        <section className="panel" aria-label={t('trio')}>
          <div className="panel-header"><span>{t('trio')}</span></div>
          <ul className={styles.bullets}>{reading.keyTrio.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
        <section className="panel" aria-label={t('axis')}>
          <div className="panel-header"><span>{t('axis')}</span></div>
          <div className={styles.body}>
            <p className={styles.kv}><b>{t('rahuSide')}</b> {list(reading.axis.rahuSide)}</p>
            <p className={styles.kv}><b>{t('ketuSide')}</b> {list(reading.axis.ketuSide)}</p>
            <ul className={styles.bullets}>{reading.axis.lines.map((line) => <li key={line}>{line}</li>)}</ul>
          </div>
        </section>
      </div>
      ) : null}

      {view === 'strength' ? (
      <section className="panel" aria-label={t('planets')}>
        <div className="panel-header"><span>{t('planets')}</span></div>
        <div className={styles.body}>
          <p className={styles.note}>{t('planetsNote')}</p>
          <div className={shared.findings}>
            {reading.planets.map((p) => (
              <article key={p.id} className={`${shared.finding} ${TONE[p.strength === 'strong' ? 'good' : p.strength === 'weak' ? 'hard' : 'mixed']}`}>
                <div className={styles.planetHead}>
                  <p className={shared.findingAnswer}>
                    {gName(p.id)} <span className={styles.muted}>{sName(p.rashi)} {Math.floor(deg(p.id) ?? p.degree)}°{p.retro && p.id !== 'Ra' && p.id !== 'Ke' ? ` ${t('retro')}` : ''}</span>
                  </p>
                  <span className={`${styles.badge} ${STRENGTH_CLASS[p.strength]}`}>{t(p.strength)}</span>
                </div>
                <p className={styles.kv}><b>{t('combination')}</b> {list([...p.combination, ...p.retroCombination])}</p>
                <p className={styles.kv}><b>{t('support')}</b> {list(p.support)}</p>
                <p className={styles.kv}><b>{t('future')}</b> {list(p.future)} · <b>{t('past')}</b> {list(p.past)}</p>
                {p.reasons.length || p.lines.length ? (
                  <details className={styles.more}>
                    <summary>{t('whyStrength')}</summary>
                    <ul className={styles.bullets}>
                      {[...p.reasons, ...p.lines].map((line, i) => <li key={`${p.id}-${i}`}>{line}</li>)}
                    </ul>
                  </details>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {view === 'karakas' ? (
      <section className="panel" aria-label={t('karakas')}>
        <div className="panel-header"><span>{t('karakas')}</span></div>
        <div className={styles.body}>
          <p className={styles.note}>{t('karakasNote')}</p>
          <div className={shared.findings}>
            {reading.karakas.map((k) => (
              <article key={k.id} className={`${shared.finding} ${TONE[k.tone]}`}>
                <p className={shared.findingTitle}>{k.title} · {gName(k.graha)}</p>
                <ul className={styles.bullets}>{k.lines.map((line, i) => <li key={`${k.id}-${i}`}>{line}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {view === 'exchanges' ? (
      <section className="panel" aria-label={t('exchanges')}>
        <div className="panel-header"><span>{t('exchanges')}</span></div>
        <div className={styles.body}>
          <p className={styles.note}>{t('exchangesNote')}</p>
          {reading.exchanges.length ? (
            <div className={shared.findings}>
              {reading.exchanges.map((ex) => (
                <article key={`${ex.kind}-${ex.planet}-${ex.sign}`} className={`${shared.finding} ${TONE[ex.tone]}`}>
                  <p className={shared.findingTitle}>{t(ex.kind)} · {gName(ex.planet)} / {gName(ex.partner)}</p>
                  <p className={shared.findingBody}>{ex.text}</p>
                </article>
              ))}
            </div>
          ) : <p className={styles.muted}>{t('noExchanges')}</p>}
        </div>
      </section>
      ) : null}

      {view === 'progressions' ? (
      <section className="panel" aria-label={t('progressions')}>
        <div className="panel-header"><span>{t('progressions')}</span></div>
        <div className={styles.body}>
          <p className={styles.note}>{t('progressionsNote')}</p>
          {reading.progressions.map((track) => <Track key={track.planet} track={track} />)}
        </div>
      </section>
      ) : null}

      {view === 'years' ? <YearBoard years={reading.jupiterYears} saturn={reading.saturnMinors} /> : null}

      {view === 'overview' && reading.beforeBirth.length ? (
        <Reference label={t('beforeBirth')}>
          <ul className={styles.bullets}>{reading.beforeBirth.map((line) => <li key={line}>{line}</li>)}</ul>
        </Reference>
      ) : null}

      {view === 'overview' ? (
        <Reference label={t('method')}>
          <ul className={styles.bullets}>{reading.method.map((line) => <li key={line}>{line}</li>)}</ul>
        </Reference>
      ) : null}
    </div>
  )
}

function PeriodTable({ rows, showTone = true }: { rows: readonly BnnPeriod[]; showTone?: boolean }) {
  const t = useTranslations('nadi.bnn')
  const { hi } = useLang()
  const [open, setOpen] = useState<number | null>(() => rows.find((r) => r.now)?.index ?? null)
  const gName = (id: BnnGraha) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id])
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">{t('sign')}</th>
            <th scope="col">{t('ages')}</th>
            <th scope="col">{t('dates')}</th>
            <th scope="col">{t('meets')}</th>
            {showTone ? <th scope="col">{t('reading')}</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const expanded = open === row.index
            return (
              <React.Fragment key={`${row.planet}-${row.level}-${row.index}`}>
                <tr
                  className={`${styles.row} ${row.now ? styles.rowNow : ''}`}
                  onClick={() => setOpen(expanded ? null : row.index)}
                >
                  <td>
                    <button type="button" className={styles.rowBtn} aria-expanded={expanded}>
                      {hi ? RASHI_HI[row.sign] : RASHI_NAMES[row.sign]}
                    </button>
                    {row.now ? <span className={styles.tag}>{t('now')}</span> : null}
                    {row.retroStep ? <span className={styles.tagMuted}>{t('retroStep')}</span> : null}
                  </td>
                  <td className={styles.num}>{row.fromAge}–{row.toAge}</td>
                  <td className={styles.num}>{row.from}{row.to ? ` → ${row.to}` : ''}</td>
                  <td>{row.meets.length ? row.meets.map(gName).join(', ') : '—'}</td>
                  {showTone ? (
                    <td>
                      <span className={`${styles.badge} ${row.tone === 'good' ? styles.badgeGood : row.tone === 'hard' ? styles.badgeHard : styles.badgeMixed}`}>
                        {t(`tone_${row.tone}`)}
                      </span>
                      {row.lasting ? <span className={styles.tagMuted}>{t('lasting')}</span> : null}
                    </td>
                  ) : null}
                </tr>
                {expanded ? (
                  <tr className={styles.detailRow}>
                    <td colSpan={showTone ? 5 : 4}>
                      <ul className={styles.bullets}>{row.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
                    </td>
                  </tr>
                ) : null}
              </React.Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Track({ track }: { track: BnnProgressionTrack }) {
  const t = useTranslations('nadi.bnn')
  return (
    <div className={styles.track}>
      <h4 className={styles.trackTitle}>{t(`track_${track.planet}`)}</h4>
      <p className={styles.note}>{track.note}</p>
      <PeriodTable rows={track.majors} />
    </div>
  )
}

function YearBoard({ years, saturn }: { years: readonly BnnPeriod[]; saturn: readonly BnnPeriod[] }) {
  const t = useTranslations('nadi.bnn')
  const nowIdx = years.findIndex((y) => y.now)
  const start = nowIdx >= 0 ? Math.max(0, nowIdx - 2) : 0
  const near = years.slice(start, start + 14)
  return (
    <section className="panel" aria-label={t('years')}>
      <div className="panel-header"><span>{t('years')}</span></div>
      <div className={styles.body}>
        <p className={styles.note}>{t('yearsNote')}</p>
        <PeriodTable rows={near} />
        <Reference label={t('allYears')}>
          <PeriodTable rows={years} />
        </Reference>
        <Reference label={t('saturnMinors')}>
          <PeriodTable rows={saturn} />
        </Reference>
      </div>
    </section>
  )
}

function TopicBoard({ topics }: { topics: readonly BnnTopicReading[] }) {
  const t = useTranslations('nadi.bnn')
  const { hi } = useLang()
  const [open, setOpen] = useState<string>(topics[0]?.id ?? '')
  const topic = topics.find((tp) => tp.id === open) ?? topics[0]
  if (!topic) return null
  const promiseClass = topic.promise === 'strong' ? styles.badgeGood : topic.promise === 'weak' ? styles.badgeHard : styles.badgeMixed
  return (
    <section className="panel" aria-label={t('topics')}>
      <div className="panel-header"><span>{t('topics')}</span></div>
      <div className={styles.body}>
        <p className={styles.note}>{t('topicsNote')}</p>
        <div className={styles.topicPicker} role="tablist" aria-label={t('topics')}>
          {topics.map((tp) => (
            <button
              key={tp.id}
              type="button"
              role="tab"
              aria-selected={tp.id === topic.id}
              className={`${styles.topicChip} ${tp.id === topic.id ? styles.topicChipActive : ''}`}
              onClick={() => setOpen(tp.id)}
            >
              <span className={`${styles.dot} ${tp.tone === 'good' ? styles.dotGood : tp.tone === 'hard' ? styles.dotHard : styles.dotMixed}`} aria-hidden />
              {tp.title}
            </button>
          ))}
        </div>
        <article className={`${shared.finding} ${TONE[topic.tone]}`}>
          <div className={styles.planetHead}>
            <p className={shared.findingAnswer}>{topic.title}</p>
            <span className={`${styles.badge} ${promiseClass}`}>{t(`promise_${topic.promise}`)}</span>
          </div>
          {topic.next ? (
            <p className={styles.kv}>
              <b>{topic.next.now ? t('runningNow') : t('nextWindow')}</b> {topic.next.fromAge}–{topic.next.toAge} · {topic.next.from} → {topic.next.to} · {hi ? RASHI_HI[topic.next.sign] : RASHI_NAMES[topic.next.sign]}
            </p>
          ) : null}
          <ul className={styles.bullets}>{topic.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
          {topic.fields.length ? (
            <>
              <p className={shared.findingTitle}>{t('fields')}</p>
              <ul className={styles.bullets}>{topic.fields.map((line, i) => <li key={i}>{line}</li>)}</ul>
            </>
          ) : null}
        </article>
        {topic.windows.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t('ages')}</th>
                  <th scope="col">{t('dates')}</th>
                  <th scope="col">{t('sign')}</th>
                  <th scope="col">{t('reading')}</th>
                </tr>
              </thead>
              <tbody>
                {topic.windows.map((w) => (
                  <tr key={`${w.fromAge}-${w.sign}`} className={w.now ? styles.rowNow : w.past ? styles.rowPast : undefined}>
                    <td className={styles.num}>
                      {w.fromAge}–{w.toAge}
                      {w.now ? <span className={styles.tag}>{t('now')}</span> : null}
                      {w.past ? <span className={styles.tagMuted}>{t('passed')}</span> : null}
                    </td>
                    <td className={styles.num}>{w.from} → {w.to}</td>
                    <td>{hi ? RASHI_HI[w.sign] : RASHI_NAMES[w.sign]}</td>
                    <td>
                      <span className={`${styles.badge} ${w.confirmed ? styles.badgeGood : styles.badgeMixed}`}>{w.confirmed ? t('confirmed') : t('possible')}</span>
                      <span className={styles.windowText}>{w.text}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  )
}

function TransitBoard({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('nadi.bnn')
  const { hi, lang } = useLang()
  const [rows, setRows] = useState<BnnTransitRow[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancel = false
    setRows(null)
    setError(false)
    const settings = chart.meta?.settings
    const params = new URLSearchParams({
      at: new Date().toISOString(),
      ayanamsha: settings?.ayanamsha ?? DEFAULT_AYANAMSHA,
      node: settings?.nodeMode === 'mean' ? 'mean' : 'true',
    })
    fetch(`/api/transits/planets?${params}`)
      .then((res) => res.json())
      .then((body: { success?: boolean; grahas?: { id: string; rashi: Rashi; degree: number; isRetro?: boolean }[] }) => {
        if (cancel) return
        const sky = (body.grahas ?? []).filter((g) => ['Ju', 'Sa', 'Ra', 'Ke'].includes(g.id) && g.rashi)
          .map((g) => ({ id: g.id as BnnGraha, rashi: g.rashi, degree: g.degree, isRetro: g.isRetro }))
        if (!body.success || sky.length === 0) { setError(true); return }
        const natal = chart.grahas.map((g) => ({ id: g.id, rashi: g.rashi, degree: g.degree, isRetro: g.isRetro }))
        setRows(readBnnTransits(natal, sky, lang))
      })
      .catch(() => { if (!cancel) setError(true) })
    return () => { cancel = true }
  }, [chart, lang])

  return (
    <section className="panel" aria-label={t('transits')}>
      <div className="panel-header"><span>{t('transits')}</span></div>
      <div className={styles.body}>
        <p className={styles.note}>{t('transitsNote')}</p>
        {error ? <p className={styles.muted}>{t('transitsError')}</p> : null}
        {!error && rows == null ? <p className={styles.muted}>{t('transitsLoading')}</p> : null}
        {rows ? (
          <div className={shared.findings}>
            {rows.map((row) => (
              <article key={row.planet} className={`${shared.finding} ${TONE[row.tone]}`}>
                <div className={styles.planetHead}>
                  <p className={shared.findingAnswer}>
                    {hi ? GRAHA_HI[row.planet] : GRAHA_NAMES[row.planet]} <span className={styles.muted}>{hi ? RASHI_HI[row.sign] : RASHI_NAMES[row.sign]} {Math.floor(row.degree)}°</span>
                  </p>
                  {row.serious ? <span className={`${styles.badge} ${styles.badgeHard}`}>{t('serious')}</span> : null}
                </div>
                <ul className={styles.bullets}>{row.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
