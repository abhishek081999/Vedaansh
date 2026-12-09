'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/finance/FinancePanels.tsx
//  The ten reading panels of the finance desk. Each has a visual and
//  the data behind it; panels that are null in a Free reading render a
//  locked sample under PlanGate.
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import {
  AreaChart,
  BarList,
  DivergingBarList,
  Heatmap,
  Legend,
  RadarChart,
  SegmentRing,
  TimelineBand,
  type BandSegment,
} from '@/components/ui/viz'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { Link } from '@/i18n/navigation'
import type { UserPlan } from '@/types/astrology'
import type { FinanceReading } from '@/lib/readings/finance'
import type { Band } from '@/lib/engine/finance/types'
import type { SnapshotFactor } from '@/lib/engine/finance/snapshot'
import type { LunationLean, Supply } from '@/lib/engine/finance/market'
import type { RemedyNeed } from '@/lib/engine/finance/remedies'
import { cn } from '@/lib/ui/cn'
import { BAND_COLOR, BAND_LEVEL, BandBadge, FactorTable, Panel, bandClass, useNames, useSourceLabel } from './financeUi'
import css from './FinanceDesk.module.css'

type Focus = (houses: number[]) => void

interface PanelProps {
  reading: FinanceReading
  userPlan: UserPlan
  onFocus: Focus
}

/** Locked panel for Free: a sample visual under the Gold gate. */
function Locked({ userPlan, title }: { userPlan: UserPlan; title: string }) {
  const t = useTranslations('finance.page')
  return (
    <>
      <PlanGate userPlan={userPlan} required="gold" featureName={title}>
        <div className={css.sample} aria-hidden>
          <BarList
            rows={[5, 3, 4, 2, 3].map((v, i) => ({ key: String(i), label: '— — —', value: v, color: 'var(--gold)' }))}
            max={5}
          />
        </div>
      </PlanGate>
      <p className={css.muted}>{t('lockedHint')}</p>
    </>
  )
}

// ── 1. Snapshot ───────────────────────────────────────────────

export function SnapshotPanel({ reading, onFocus }: PanelProps) {
  const t = useTranslations('finance.snapshot')
  const tScore = useTranslations('finance.score')
  const tFrom = useTranslations('finance.from')
  const tBand = useTranslations('finance.band')
  const fromLabel = (f: SnapshotFactor) => {
    const m = /^house-(\d+)$/.exec(f.from)
    return m ? tFrom('house', { n: m[1] }) : tFrom(f.from)
  }
  const s = reading.snapshot
  return (
    <Panel id="fin-snapshot" title={t('title')} caption={t('caption')}>
      <div className={css.snapGrid}>
        <div className={css.radar}>
          <RadarChart
            axes={s.map(x => tScore(x.id))}
            series={[{ label: t('title'), values: s.map(x => BAND_LEVEL[x.band]), color: 'var(--gold)' }]}
            max={4}
            size={200}
            ariaLabel={t('radar')}
          />
          <Legend items={(['strong', 'supportive', 'mixed', 'weak'] as Band[]).map(b => ({ label: tBand(b), color: BAND_COLOR[b] }))} />
        </div>
        <div className={css.cards}>
          {s.map(x => (
            <article key={x.id} className={cn(css.card, bandClass(x.band))}>
              <div className={css.cardHead}>
                <h3 className={css.cardTitle}>{tScore(x.id)}</h3>
                <BandBadge band={x.band} />
              </div>
              <div className={css.meter} aria-hidden>
                {[1, 2, 3, 4].map(i => <span key={i} className={cn(css.pip, i <= BAND_LEVEL[x.band] && css.pipOn)} style={{ '--i': i } as React.CSSProperties} />)}
              </div>
              <p className={css.text}>{x.headline}</p>
              {x.up.length || x.down.length ? (
                <div className={css.why}>
                  {x.up.length ? <span className={css.whyLabel}>{t('lifts')}</span> : null}
                  {x.up.map((f, i) => (
                    <button key={`u-${f.id}-${f.from}-${i}`} type="button" className={cn(css.chip, css.chipPlus)} title={f.text} onClick={() => f.houses.length && onFocus(f.houses)}>
                      {fromLabel(f)}
                    </button>
                  ))}
                  {x.down.length ? <span className={css.whyLabel}>{t('drags')}</span> : null}
                  {x.down.map((f, i) => (
                    <button key={`d-${f.id}-${f.from}-${i}`} type="button" className={cn(css.chip, css.chipMinus)} title={f.text} onClick={() => f.houses.length && onFocus(f.houses)}>
                      {fromLabel(f)}
                    </button>
                  ))}
                </div>
              ) : null}
              {reading.full ? <FactorTable factors={x.factors} from={fromLabel} /> : null}
            </article>
          ))}
        </div>
      </div>
    </Panel>
  )
}

// ── 2. Yogas ──────────────────────────────────────────────────

export function YogasPanel({ reading, onFocus }: PanelProps) {
  const t = useTranslations('finance.yogas')
  const n = useNames()
  const source = useSourceLabel()
  const yogas = reading.yogas
  return (
    <Panel id="fin-yogas" title={t('title')} caption={t('caption')}>
      {yogas.length === 0 ? <p className={css.muted}>{t('none')}</p> : (
        <div className={css.cardsWide}>
          {yogas.map((y, i) => (
            <article
              key={`${y.id}-${i}`}
              className={cn(css.card, y.nature === 'poverty' ? css.bandWeak : y.status === 'present' ? css.bandStrong : css.bandMixed)}
            >
              <div className={css.cardHead}>
                <h3 className={css.cardTitle}>{y.name}</h3>
                <span className={cn(css.badge, y.status === 'cancelled' && css.struck)}>{t(`status.${y.status}`)}</span>
              </div>
              <p className={css.meta}>
                {t(y.nature)} · {n.list(y.planets)}{y.houses.length ? ` · ${t('houses', { houses: y.houses.join(', ') })}` : ''}
              </p>
              {y.meaning ? <p className={css.text}>{y.meaning}</p> : null}
              {y.formedBy.length ? (
                <>
                  <h4 className={css.sub}>{t('formed')}</h4>
                  <ul className={css.list}>{y.formedBy.map((s, k) => <li key={k}>{s}</li>)}</ul>
                </>
              ) : null}
              {y.weakenedBy.length ? (
                <>
                  <h4 className={css.sub}>{t('weakened')}</h4>
                  <ul className={css.list}>{y.weakenedBy.map((w, i) => <li key={`${w.id}-${i}`}>{w.text}</li>)}</ul>
                </>
              ) : null}
              {y.cancelledBy.length ? (
                <>
                  <h4 className={css.sub}>{t('cancelled')}</h4>
                  <ul className={css.list}>{y.cancelledBy.map((w, i) => <li key={`${w.id}-${i}`}>{w.text}</li>)}</ul>
                </>
              ) : null}
              <p className={css.refs}>{y.refs.map(source).join('; ')}</p>
              {y.houses.length ? (
                <button type="button" className={css.linkBtn} onClick={() => onFocus(y.houses)}>{t('show')}</button>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </Panel>
  )
}

// ── 3. Sources of income ──────────────────────────────────────

export function IncomePanel({ reading, userPlan, onFocus }: PanelProps) {
  const t = useTranslations('finance.income')
  const tRole = useTranslations('finance.role')
  const n = useNames()
  if (!reading.full) {
    return <Panel id="fin-income" title={t('title')} caption={t('caption')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const { hora, d11, houses } = reading
  return (
    <Panel id="fin-income" title={t('title')} caption={t('caption')}>
      <div className={css.split}>
        <div>
          <h3 className={css.sub}>{t('houses')}</h3>
          <DivergingBarList
            rows={houses.map(h => ({
              key: String(h.house),
              label: (
                <button type="button" className={css.linkBtn} onClick={() => onFocus([h.house])}>
                  {h.house} · {tRole(h.role)}
                </button>
              ),
              value: Math.round(h.score * 10) / 10,
            }))}
          />
        </div>
        <div>
          <h3 className={css.sub}>{t('hora')}</h3>
          <div className={css.ringRow}>
            <SegmentRing
              segments={[
                { label: t('sunHora'), value: hora.sunHora.length, max: hora.sunHora.length || 0.001, color: 'var(--gold)' },
                { label: t('moonHora'), value: hora.moonHora.length, max: hora.moonHora.length || 0.001, color: 'var(--teal)' },
              ]}
            />
            <dl className={css.facts}>
              <dt>{t('sunHora')}</dt><dd>{n.list(hora.sunHora)}</dd>
              <dt>{t('moonHora')}</dt><dd>{n.list(hora.moonHora)}</dd>
            </dl>
          </div>
          <p className={css.text}>{t(`lean.${hora.lean}`)} {t('lagnaIn', { side: t(hora.lagnaSide) })}</p>
          <h4 className={css.sub}>{t('keyPlanets')}</h4>
          <ul className={css.list}>
            {hora.keyPlanets.map(k => (
              <li key={`${k.role}-${k.id}`}>
                {t(`keyRole.${k.role}`)}: {n.g(k.id)} — {k.comfortable ? t('comfortable') : t('uncomfortable')}
              </li>
            ))}
          </ul>
          <FactorTable factors={hora.factors} />
          <h3 className={css.sub}>{t('d11')} <BandBadge band={d11.band} /></h3>
          <p className={css.meta}>
            {t('d11Lagna', { sign: n.r(d11.lagna) })}
            {d11.eleventh.length ? ` · ${t('d11Eleventh', { planets: n.list(d11.eleventh) })}` : ''}
          </p>
          <FactorTable factors={d11.factors} />
        </div>
      </div>
    </Panel>
  )
}

// ── 4. Special lagnas & Jaimini ───────────────────────────────

export function LagnasPanel({ reading, userPlan, onFocus }: PanelProps) {
  const t = useTranslations('finance.lagnas')
  const n = useNames()
  if (!reading.full) {
    return <Panel id="fin-lagnas" title={t('title')} caption={t('caption')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const { lagnas, jaimini } = reading
  return (
    <Panel id="fin-lagnas" title={t('title')} caption={t('caption')}>
      {!lagnas && !jaimini ? <p className={css.muted}>{t('missing')}</p> : null}
      <div className={css.cardsWide}>
        {lagnas?.lagnas.map(l => (
          <article key={l.id} className={cn(css.card, bandClass(l.band))}>
            <div className={css.cardHead}>
              <h3 className={css.cardTitle}>{l.name}</h3>
              <BandBadge band={l.band} />
            </div>
            <p className={css.meta}>
              {n.r(l.rashi)} · <button type="button" className={css.linkBtn} onClick={() => onFocus([l.house])}>{t('house', { house: l.house })}</button>
            </p>
            <p className={css.text}>{t('lord', { lord: n.g(l.lord), house: l.lordHouse })}</p>
            {l.moneyPeriodLords.length ? <p className={css.text}>{t('periods', { planets: n.list(l.moneyPeriodLords) })}</p> : null}
            <FactorTable factors={l.factors} />
          </article>
        ))}
        {lagnas?.bhriguBindu ? (
          <article className={css.card}>
            <h3 className={css.cardTitle}>{t('bhrigu')}</h3>
            <p className={css.meta}>
              {n.r(lagnas.bhriguBindu.rashi)} · <button type="button" className={css.linkBtn} onClick={() => onFocus([lagnas.bhriguBindu!.house])}>{t('house', { house: lagnas.bhriguBindu.house })}</button>
            </p>
          </article>
        ) : null}
        {jaimini ? (
          <article className={cn(css.card, bandClass(jaimini.band))}>
            <div className={css.cardHead}>
              <h3 className={css.cardTitle}>{t('jaimini')}</h3>
              <BandBadge band={jaimini.band} />
            </div>
            <p className={css.meta}>{t('al', { sign: n.r(jaimini.AL), house: jaimini.alHouse })} · {t(`set.${jaimini.set}`)}</p>
            <dl className={css.facts}>
              <dt>{t('second')}</dt><dd>{n.r(jaimini.second.rashi)} — {n.list(jaimini.second.occupants, t('empty'))}</dd>
              <dt>{t('eleventh')}</dt><dd>{n.r(jaimini.eleventh.rashi)} — {n.list(jaimini.eleventh.occupants, t('empty'))}</dd>
              <dt>{t('twelfth')}</dt><dd>{n.r(jaimini.twelfth.rashi)} — {n.list(jaimini.twelfth.occupants, t('empty'))}</dd>
            </dl>
            <p className={css.text}>{t('a11', { house: jaimini.A11.fromAL })} · {t('a12', { house: jaimini.A12.fromAL })}</p>
            <FactorTable factors={jaimini.factors} />
          </article>
        ) : null}
      </div>
    </Panel>
  )
}

// ── 5. Ashtakavarga ───────────────────────────────────────────

export function AvPanel({ reading, userPlan }: PanelProps) {
  const t = useTranslations('finance.av')
  if (!reading.full) {
    return <Panel id="fin-av" title={t('title')} caption={t('caption')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const av = reading.av
  if (!av) return <Panel id="fin-av" title={t('title')}><p className={css.muted}>{t('missing')}</p></Panel>
  const checks = [
    ['elevenOverTen', av.rule.elevenOverTen],
    ['twelveUnderEleven', av.rule.twelveUnderEleven],
    ['lagnaOverTwelve', av.rule.lagnaOverTwelve],
  ] as const
  return (
    <Panel id="fin-av" title={t('title')} caption={t('caption')} aside={<BandBadge band={av.band} />}>
      <div className={css.heat}>
        <Heatmap
          rows={[t('row')]}
          cols={av.savByHouse.map((_, i) => String(i + 1))}
          values={[av.savByHouse]}
          mid={28}
          highlightCols={[1, 9, 10, 11]}
          ariaLabel={t('caption')}
        />
      </div>
      <h3 className={css.sub}>{t('rule')}</h3>
      <ul className={css.checks}>
        {checks.map(([k, ok]) => (
          <li key={k} className={ok ? css.ok : css.no}>
            <span className={css.checkMark}>{ok ? t('yes') : t('no')}</span> {t(k)}
          </li>
        ))}
      </ul>
      <p className={css.text}>{t(`met.${av.rule.met}`)}</p>
      {av.jupiter ? <p className={css.text}>{t('jupiter', av.jupiter)}</p> : null}
      <FactorTable factors={av.factors} />
    </Panel>
  )
}

// ── 6. Money timeline ─────────────────────────────────────────

export function TimelinePanel({ reading, userPlan }: PanelProps) {
  const t = useTranslations('finance.timeline')
  const tBand = useTranslations('finance.band')
  const n = useNames()
  if (!reading.full) {
    return <Panel id="fin-timeline" title={t('title')} caption={t('caption')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const tl = reading.timeline
  if (!tl || !tl.periods.length) return <Panel id="fin-timeline" title={t('title')}><p className={css.muted}>{t('missing')}</p></Panel>

  const segs: BandSegment[] = []
  for (const p of tl.periods) {
    const label = `${n.g(p.md)}–${n.g(p.ad)}`
    segs.push({ key: `v-${p.start}`, start: p.start, end: p.end, lane: 0, color: BAND_COLOR[p.band], label: p.ad, emphasis: p.isCurrent, title: `${label}: ${tBand(p.band)}` })
    if (p.yogini) segs.push({ key: `y-${p.start}`, start: p.start, end: p.end, lane: 1, color: BAND_COLOR[p.yogini.band], title: `${n.g(p.yogini.md)}–${n.g(p.yogini.ad)}: ${tBand(p.yogini.band)}` })
    if (p.chara) segs.push({ key: `c-${p.start}`, start: p.start, end: p.end, lane: 2, color: BAND_COLOR[p.chara.band], title: `${n.r(p.chara.sign)}: ${tBand(p.chara.band)}` })
  }
  const card = (key: 'current' | 'nextPeak', p: typeof tl.current) => (
    <article className={cn(css.card, p && bandClass(p.band))}>
      <div className={css.cardHead}>
        <h3 className={css.cardTitle}>{t(key)}</h3>
        {p ? <BandBadge band={p.band} /> : null}
      </div>
      {p ? (
        <>
          <p className={css.big}>{n.g(p.md)}–{n.g(p.ad)}</p>
          <p className={css.meta}>{n.date(p.start)} – {n.date(p.end)}</p>
          <p className={css.meta}>{t('agree', { agree: p.agree, against: p.against })}</p>
          <ul className={css.list}>{p.factors.slice(0, 4).map((f, i) => <li key={`${f.id}-${i}`}>{f.text}</li>)}</ul>
        </>
      ) : <p className={css.muted}>{t('noPeak')}</p>}
    </article>
  )

  return (
    <Panel id="fin-timeline" title={t('title')} caption={t('caption')}>
      <div className={css.scrollX}>
        <TimelineBand
          segments={segs}
          now={new Date().toISOString()}
          laneLabels={[t('lanes.vimshottari'), t('lanes.yogini'), t('lanes.chara')]}
          tickFormat={ms => String(new Date(ms).getUTCFullYear())}
          ariaLabel={t('title')}
        />
      </div>
      <div className={css.cardsWide}>
        {card('current', tl.current)}
        {card('nextPeak', tl.nextPeak)}
      </div>
      <details className={css.data}>
        <summary>{t('reasons')}</summary>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th scope="col">{t('period')}</th>
                <th scope="col">{t('dates')}</th>
                <th scope="col">{t('band')}</th>
                <th scope="col">{t('systems')}</th>
                <th scope="col">{t('reasons')}</th>
              </tr>
            </thead>
            <tbody>
              {tl.periods.map(p => (
                <tr key={p.start} className={p.isCurrent ? css.rowNow : undefined}>
                  <td>{n.g(p.md)}–{n.g(p.ad)}</td>
                  <td>{n.date(p.start)} – {n.date(p.end)}</td>
                  <td><BandBadge band={p.band} /></td>
                  <td className={css.num}>{p.agree}/{p.against}</td>
                  <td>{p.factors.slice(0, 3).map(f => f.text).join(' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Panel>
  )
}

// ── 7. Money windows ──────────────────────────────────────────

export function WindowsPanel({ reading, userPlan }: PanelProps) {
  const t = useTranslations('finance.windows')
  const tWin = useTranslations('finance.winFactor')
  const n = useNames()
  if (!reading.full) {
    return <Panel id="fin-windows" title={t('title')} caption={t('caption')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const w = reading.windows
  if (!w || !w.months.length) return <Panel id="fin-windows" title={t('title')}><p className={css.muted}>{t('missing')}</p></Panel>
  const months = w.months
  const win = (id: string) => (tWin.has(id) ? tWin(id) : id)
  return (
    <Panel id="fin-windows" title={t('title')} caption={t('caption')}>
      <div className={css.scrollX}>
        <AreaChart
          series={[{ label: t('chart'), color: 'var(--gold)', points: months.map((m, i) => ({ x: i, y: m.score })) }]}
          marker={0}
          xFormat={i => (months[Math.round(i)] ? n.month(months[Math.round(i)].month) : '')}
          height={170}
          ariaLabel={t('chart')}
        />
      </div>
      <div className={css.monthStrip} aria-hidden>
        {months.map(m => (
          <span key={m.month} className={cn(css.monthCell, bandClass(m.band))} title={`${n.month(m.month)}: ${m.band}`}>
            {n.month(m.month)}
          </span>
        ))}
      </div>
      {w.windows.length === 0 ? <p className={css.muted}>{t('none')}</p> : (
        <div className={css.cardsWide}>
          {w.windows.map(x => (
            <article key={`${x.kind}-${x.start}`} className={cn(css.card, x.kind === 'peak' ? css.bandStrong : css.bandWeak)}>
              <div className={css.cardHead}>
                <h3 className={css.cardTitle}>{t(x.kind)}</h3>
                <span className={css.badge}>{t('months', { n: x.months })}</span>
              </div>
              <p className={css.meta}>{n.month(x.start)}{x.end !== x.start ? ` – ${n.month(x.end)}` : ''}</p>
              <div className={css.why}>
                {x.highlights.slice(0, 6).map(id => (
                  <span key={id} className={cn(css.chip, x.kind === 'peak' ? css.chipPlus : css.chipMinus)}>{win(id)}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
      <details className={css.data}>
        <summary>{t('month')}</summary>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th scope="col">{t('month')}</th>
                <th scope="col">{t('signs')}</th>
                <th scope="col">{t('dasha')}</th>
                <th scope="col">{t('chart')}</th>
                <th scope="col">{t('notes')}</th>
              </tr>
            </thead>
            <tbody>
              {months.map(m => (
                <tr key={m.month}>
                  <td>{n.month(m.month)}</td>
                  <td>{n.r(m.signs.Ju)} · {n.r(m.signs.Sa)} · {n.r(m.signs.Ra)}</td>
                  <td>{m.dasha ? `${n.g(m.dasha.md)}–${n.g(m.dasha.ad)}` : '—'}</td>
                  <td><BandBadge band={m.band} /></td>
                  <td>
                    {m.doubleTransit.length ? `${t('doubleTransit', { houses: m.doubleTransit.join(', ') })}. ` : ''}
                    {m.sadeSati ? `${t('sadeSati')}. ` : ''}
                    {m.eclipses.length ? `${t('eclipse')}: ${m.eclipses.map(e => n.day(e.max)).join(', ')}. ` : ''}
                    {m.factors.filter(f => f.id !== 'dasha-support' && f.id !== 'dasha-strain').map(f => win(f.id)).join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Panel>
  )
}

// ── 8. This year ──────────────────────────────────────────────

export function YearPanel({ reading, userPlan }: PanelProps) {
  const t = useTranslations('finance.year')
  const n = useNames()
  if (!reading.full) {
    return <Panel id="fin-year" title={t('title')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const y = reading.year
  if (!y) return <Panel id="fin-year" title={t('title')}><p className={css.muted}>{t('missing')}</p></Panel>
  return (
    <Panel id="fin-year" title={t('title')} caption={t('caption', { year: y.returnYear })} aside={<BandBadge band={y.band} />}>
      <p className={css.text}>
        {y.muntha ? t('muntha', { house: y.muntha.house, sign: n.r(y.muntha.rashi) }) : t('noMuntha')}
      </p>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead>
            <tr>
              <th scope="col">{t('saham')}</th>
              <th scope="col">{t('sign')}</th>
              <th scope="col" className={css.num}>{t('house')}</th>
              <th scope="col">{t('lord')}</th>
              <th scope="col">{t('sees')}</th>
              <th scope="col">{t('band')}</th>
            </tr>
          </thead>
          <tbody>
            {y.sahams.map(s => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{n.r(s.rashi)} {(s.lon % 30).toFixed(1)}°</td>
                <td className={css.num}>{s.house}</td>
                <td>{n.g(s.lord)} ({s.lordHouse})</td>
                <td>{s.lordSees ? '✓' : '—'}</td>
                <td><BandBadge band={s.band} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <FactorTable factors={y.factors} />
    </Panel>
  )
}

// ── 9. Debt & loss ────────────────────────────────────────────

export function DebtPanel({ reading, userPlan, onFocus }: PanelProps) {
  const t = useTranslations('finance.debt')
  const tRole = useTranslations('finance.role')
  const tWin = useTranslations('finance.windows')
  const n = useNames()
  if (!reading.full) {
    return <Panel id="fin-debt" title={t('title')} caption={t('caption')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const poverty = reading.yogas.filter(y => y.nature === 'poverty' && y.status !== 'cancelled')
  const weak = reading.timeline?.periods.filter(p => p.band === 'weak' && new Date(p.end).getTime() > Date.now()) ?? []
  const cautions = reading.windows?.windows.filter(w => w.kind === 'caution') ?? []
  const drains = reading.houses.filter(h => [6, 8, 12].includes(h.house))
  return (
    <Panel id="fin-debt" title={t('title')} caption={t('caption')}>
      <div className={css.split}>
        <div>
          <h3 className={css.sub}>{t('balance')}</h3>
          <DivergingBarList
            rows={drains.map(h => ({
              key: String(h.house),
              label: <button type="button" className={css.linkBtn} onClick={() => onFocus([h.house])}>{h.house} · {tRole(h.role)}</button>,
              value: Math.round(h.score * 10) / 10,
            }))}
          />
          {drains.map(h => <FactorTable key={h.house} factors={h.factors} />)}
        </div>
        <div>
          <h3 className={css.sub}>{t('poverty')}</h3>
          {poverty.length ? (
            <ul className={css.list}>{poverty.map((y, i) => <li key={`${y.id}-${i}`}><strong>{y.name}</strong> — {y.meaning}</li>)}</ul>
          ) : <p className={css.muted}>{t('noPoverty')}</p>}
          <h3 className={css.sub}>{t('weakPeriods')}</h3>
          {weak.length ? (
            <ul className={css.list}>{weak.slice(0, 6).map(p => <li key={p.start}>{n.g(p.md)}–{n.g(p.ad)}: {n.date(p.start)} – {n.date(p.end)}</li>)}</ul>
          ) : <p className={css.muted}>{t('noWeak')}</p>}
          <h3 className={css.sub}>{t('cautionMonths')}</h3>
          {cautions.length ? (
            <ul className={css.list}>{cautions.map(w => <li key={w.start}>{n.month(w.start)}{w.end !== w.start ? ` – ${n.month(w.end)}` : ''} ({tWin('months', { n: w.months })})</li>)}</ul>
          ) : <p className={css.muted}>{t('noCaution')}</p>}
        </div>
      </div>
    </Panel>
  )
}

// ── 10. KP ────────────────────────────────────────────────────

export function KpPanel({ reading, userPlan, onFocus }: PanelProps) {
  const t = useTranslations('finance.kp')
  const n = useNames()
  if (!reading.full) {
    return <Panel id="fin-kp" title={t('title')} caption={t('caption')}><Locked userPlan={userPlan} title={t('title')} /></Panel>
  }
  const kp = reading.kp
  if (!kp) return <Panel id="fin-kp" title={t('title')}><p className={css.muted}>{t('missing')}</p></Panel>
  return (
    <Panel id="fin-kp" title={t('title')} caption={t('caption')} aside={<BandBadge band={kp.band} />}>
      <p className={css.meta}>
        {t('income')}: <strong>{t(`verdicts.${kp.income}`)}</strong> · {t('speculation')}: <strong>{t(`verdicts.${kp.speculation}`)}</strong>
      </p>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead>
            <tr>
              <th scope="col" className={css.num}>{t('cusp')}</th>
              <th scope="col">{t('chain')}</th>
              <th scope="col">{t('signifies')}</th>
              <th scope="col">{t('verdict')}</th>
            </tr>
          </thead>
          <tbody>
            {kp.cusps.map(c => (
              <tr key={c.house}>
                <td className={css.num}><button type="button" className={css.linkBtn} onClick={() => onFocus([c.house])}>{c.house}</button></td>
                <td>{n.g(c.signLord)} · {n.g(c.starLord)} · <strong>{n.g(c.subLord)}</strong></td>
                <td>
                  {c.signifies.map(h => (
                    <span key={h} className={cn(css.pill, c.favourable.includes(h) && css.chipPlus, c.adverse.includes(h) && css.chipMinus)}>{h}</span>
                  ))}
                </td>
                <td>{t(`verdicts.${c.verdict}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <FactorTable factors={kp.factors} />
    </Panel>
  )
}

// ── 11. Market sky ────────────────────────────────────────────

const SUPPLY_CLASS: Record<Supply, string> = { plenty: css.bandSupportive, scarce: css.bandWeak, mixed: css.bandMixed }
const LEAN_CLASS: Record<LunationLean, string> = { rise: css.bandStrong, fall: css.bandWeak, mixed: css.bandMixed, quiet: css.bandMixed }

function SupplyBadge({ supply }: { supply: Supply }) {
  const t = useTranslations('finance.market.supply')
  return <span className={cn(css.badge, SUPPLY_CLASS[supply])}>{t(supply)}</span>
}

export function MarketPanel({ reading, userPlan }: PanelProps) {
  const t = useTranslations('finance.market')
  const tEvent = useTranslations('finance.market.event')
  const n = useNames()
  const source = useSourceLabel()
  const m = reading.market
  if (!m) return <Panel id="fin-market" title={t('title')}><p className={css.muted}>{t('missing')}</p></Panel>

  const groups = m.today.groups
  const bands = (
    <BarList
      rows={groups.map(g => ({
        key: g.group,
        label: g.name,
        value: Math.abs(g.score),
        color: g.supply === 'plenty' ? 'var(--teal)' : g.supply === 'scarce' ? 'var(--rose)' : 'var(--text-muted)',
        valueText: t(`supply.${g.supply}`),
      }))}
      max={Math.max(3, ...groups.map(g => Math.abs(g.score)))}
    />
  )

  if (!m.full) {
    return (
      <Panel id="fin-market" title={t('title')} caption={t('caption')}>
        <p className={css.disclaimer}>{t('disclaimer')}</p>
        <p className={css.text}>{m.headline}</p>
        {bands}
        <Locked userPlan={userPlan} title={t('calendar')} />
      </Panel>
    )
  }

  const dayLabel = (iso: string) => String(Number(iso.slice(8, 10)))
  const volatileCols = m.days.flatMap((d, i) => (d.volatile ? [i] : []))
  return (
    <Panel id="fin-market" title={t('title')} caption={t('caption')}>
      <p className={css.disclaimer}>{t('disclaimer')}</p>
      <p className={css.text}>{m.headline}</p>

      <h3 className={css.sub}>{t('today')}</h3>
      {bands}

      <h3 className={css.sub}>{t('calendar')}</h3>
      <Heatmap
        rows={groups.map(g => g.name)}
        cols={m.days.map(d => dayLabel(d.date))}
        values={groups.map(g => m.days.map(d => d.groups[g.group]))}
        min={-3}
        max={3}
        mid={0}
        format={() => ''}
        highlightCols={volatileCols}
        cellTitle={(r, c, v) => `${groups[r].name} · ${n.day(m.days[c].date)} · ${v === null ? '' : v > 0 ? `+${v}` : v}`}
        ariaLabel={t('calendar')}
      />
      <Legend
        items={[
          { label: t('supply.plenty'), color: 'var(--teal)' },
          { label: t('supply.scarce'), color: 'var(--rose)' },
          { label: t('volatileDay'), color: 'var(--gold)' },
        ]}
      />

      <h3 className={css.sub}>{t('lunations')}</h3>
      <div className={css.cardsWide}>
        {m.lunations.map(l => (
          <article key={l.at} className={cn(css.card, LEAN_CLASS[l.lean])}>
            <div className={css.cardHead}>
              <h3 className={css.cardTitle}>{t(`kind.${l.kind}`)} · {n.day(l.at)}</h3>
              <span className={cn(css.badge, LEAN_CLASS[l.lean])}>{t(`lean.${l.lean}`)}</span>
            </div>
            <p className={css.meta}>{l.text}</p>
            <ul className={css.list}>
              {l.factors.map((f, i) => <li key={`${f.id}-${i}`}>{f.text}</li>)}
            </ul>
            <p className={css.meta}>
              {l.storage.text}{' '}
              <span className={cn(css.badge, l.storage.active ? css.bandStrong : css.bandMixed)}>
                {l.storage.active ? t('storeActive') : t('storeDormant')}
              </span>
            </p>
            <p className={css.muted}>{source({ source: 'brihatSamhita', where: l.storage.verse })}</p>
          </article>
        ))}
      </div>

      <h3 className={css.sub}>{t('events')}</h3>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead>
            <tr>
              <th scope="col">{t('date')}</th>
              <th scope="col">{t('eventCol')}</th>
              <th scope="col">{t('tone')}</th>
              <th scope="col">{t('source')}</th>
            </tr>
          </thead>
          <tbody>
            {m.events.map(e => (
              <tr key={`${e.kind}-${e.planet ?? ''}-${e.at}`}>
                <td>{n.day(e.at)}</td>
                <td>{e.text}</td>
                <td>{e.volatile ? <span className={cn(css.badge, css.bandStrong)}>{tEvent('volatile')}</span> : '—'}</td>
                <td className={css.muted}>{e.refs.map(source).join('; ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <details className={css.data}>
        <summary>{t('signs')}</summary>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th scope="col">{t('sign')}</th>
                <th scope="col">{t('articles')}</th>
                <th scope="col" className={css.num}>{t('score')}</th>
                <th scope="col">{t('supplyCol')}</th>
              </tr>
            </thead>
            <tbody>
              {m.today.signs.map(s => (
                <tr key={s.sign}>
                  <td>{n.r(s.sign)}</td>
                  <td>{s.items.map(i => i.name).join(', ')} <span className={css.muted}>({source({ source: 'brihatSamhita', where: s.verse })})</span></td>
                  <td className={cn(css.num, s.score > 0 ? css.plus : s.score < 0 ? css.minus : undefined)}>{s.score}</td>
                  <td><SupplyBadge supply={s.supply} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <FactorTable factors={m.today.signs.flatMap(s => s.factors.map(f => ({ ...f, id: `${s.sign}-${f.id}` })))} />
    </Panel>
  )
}

// ── 12. Remedies and muhurta ──────────────────────────────────

const NEED_CLASS: Record<RemedyNeed, string> = { high: css.bandWeak, moderate: css.bandMixed, low: css.bandSupportive }

export function RemediesPanel({ reading, userPlan }: PanelProps) {
  const t = useTranslations('finance.remedies')
  const n = useNames()
  const source = useSourceLabel()
  const links = (
    <div className={css.why}>
      <Link href="/lal-kitab" className={css.linkChip}>{t('lalKitab')}</Link>
      <Link href="/dosha" className={css.linkChip}>{t('dosha')}</Link>
      <Link href="/muhurta?purpose=BUSINESS" className={css.linkChip}>{t('muhurtaAny')}</Link>
    </div>
  )
  const r = reading.remedies
  if (!reading.full || !r) {
    return (
      <Panel id="fin-remedies" title={t('title')} caption={t('caption')}>
        <Locked userPlan={userPlan} title={t('title')} />
        {links}
      </Panel>
    )
  }
  const shown = r.planets.filter(p => p.need !== 'low')
  const cards = shown.length ? shown : r.planets.filter(p => p.roles.includes('karaka'))
  return (
    <Panel id="fin-remedies" title={t('title')} caption={t('caption')}>
      {shown.length === 0 ? <p className={css.text}>{t('allWell')}</p> : null}
      <div className={css.cardsWide}>
        {cards.map(p => (
          <article key={p.planet} className={cn(css.card, NEED_CLASS[p.need])}>
            <div className={css.cardHead}>
              <h3 className={css.cardTitle}>{n.g(p.planet)}</h3>
              <span className={cn(css.badge, NEED_CLASS[p.need])}>{t(`need.${p.need}`)}</span>
            </div>
            <div className={css.why}>
              {p.roles.map(role => <span key={role} className={css.chip}>{t(`role.${role}`)}</span>)}
            </div>
            {p.reasons.length ? <ul className={css.list}>{p.reasons.map(x => <li key={x}>{x}</li>)}</ul> : null}
            {p.teaching.deities.length ? <p className={css.meta}><strong>{t('deities')}:</strong> {p.teaching.deities.join(', ')}</p> : null}
            {p.teaching.spiritual.length ? <><p className={css.sub}>{t('spiritual')}</p><ul className={css.list}>{p.teaching.spiritual.map(x => <li key={x}>{x}</li>)}</ul></> : null}
            {p.teaching.donation.length ? <><p className={css.sub}>{t('donation')}</p><ul className={css.list}>{p.teaching.donation.map(x => <li key={x}>{x}</li>)}</ul></> : null}
            {p.teaching.seva.length ? <><p className={css.sub}>{t('seva')}</p><ul className={css.list}>{p.teaching.seva.map(x => <li key={x}>{x}</li>)}</ul></> : null}
            {p.teaching.behavioral.length ? <><p className={css.sub}>{t('behavioral')}</p><ul className={css.list}>{p.teaching.behavioral.map(x => <li key={x}>{x}</li>)}</ul></> : null}
          </article>
        ))}
      </div>

      <h3 className={css.sub}>{t('muhurtaTitle')}</h3>
      <div className={css.why}>
        {r.muhurta.map(m => (
          <Link
            key={`${m.from}-${m.to}`}
            href={`/muhurta?purpose=${m.purpose}&from=${m.from}&to=${m.to}`}
            className={cn(css.linkChip, m.kind === 'peak' && css.linkPeak)}
          >
            {t(m.kind === 'peak' ? 'muhurtaPeak' : 'muhurtaSoon', { from: n.day(m.from), to: n.day(m.to) })}
          </Link>
        ))}
      </div>
      {links}
      <p className={css.refs}>{r.refs.map(source).join('; ')}</p>
      <p className={css.muted}>{t('note')}</p>
    </Panel>
  )
}
