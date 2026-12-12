'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/yoginiLab/YoginiLabPage.tsx
//  /yogini-lab — Yogini Dasha lab for power users and admins.
//  The role is checked here for the UI and again on the server
//  (MongoDB) before anything is sent.
// ─────────────────────────────────────────────────────────────

import { useState, type ReactNode } from 'react'
import type { Rashi } from '@/types/astrology'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { useChart } from '@/components/providers/ChartProvider'
import { ChartRequiredPrompt } from '@/components/ui/ChartRequiredPrompt'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { useLang } from '@/i18n/useLang'
import { canSeeStudyTools } from '@/lib/security/roles'
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import { DashaTree } from '@/features/dasha/DashaTree'
import { cn } from '@/lib/ui/cn'
import type { DashaRead, EventKind, SystemMatch, YoginiLab, YoginiLabResponse, YoginiMoment, YoginiNature } from '@/lib/engine/yoginiLab'
import { useYoginiLab } from '@/features/yoginiLab/queries'
import css from './YoginiLabPage.module.css'

const KINDS: EventKind[] = ['marriage', 'child', 'leave_home', 'short_travel', 'far_travel', 'foreign', 'property', 'health', 'education', 'career', 'money', 'sibling', 'friendship']
type Tab = 'charts' | 'check' | 'timeline' | 'yoginis' | 'table' | 'method' | 'notes'
const TABS: Tab[] = ['charts', 'check', 'timeline', 'yoginis', 'table', 'method', 'notes']

const NATURE_CLASS: Record<YoginiNature, string> = {
  highly_benefic: css.sPass!, benefic: css.sPass!, mixed: css.sInfo!, malefic: css.sWarn!, highly_malefic: css.sFail!,
}

export default function YoginiLabPage() {
  const t = useTranslations('yoginiLab')
  const { data: session, status } = useSession()
  const { chart } = useChart()

  if (status === 'loading') return <div className={css.center}><VedaanshLoader size={40} /></div>
  if (!session?.user) return <Locked title={t('page.signInTitle')} body={t('page.lockedBody')} />
  if (!canSeeStudyTools(session.user.role)) return <Locked title={t('page.lockedTitle')} body={t('page.lockedBody')} />
  if (!chart) return <ChartRequiredPrompt title={t('page.chartRequiredTitle')} description={t('page.chartRequiredDescription')} />
  return <Lab key={`${chart.meta.birthDate}T${chart.meta.birthTime}@${chart.meta.latitude},${chart.meta.longitude}`} />
}

function Locked({ title, body }: { title: string; body: string }) {
  return (
    <div className={css.locked}>
      <h1 className={css.lockedTitle}>{title}</h1>
      <p className={css.muted}>{body}</p>
    </div>
  )
}

function Lab() {
  const t = useTranslations('yoginiLab')
  const { chart } = useChart()
  const { lang } = useLang()
  const [date, setDate] = useState('')
  // A dasha segment picked to turn the chart to; null = follow the date (event or today).
  const [pick, setPick] = useState<string | null>(null)
  const [kind, setKind] = useState<EventKind>('marriage')
  const [tab, setTab] = useState<Tab>('charts')
  const query = useYoginiLab(chart, lang, date ? { date, kind } : null, true)
  const data = query.data

  return (
    <div className={cn(css.root, 'fade-up')}>
      <header className={css.header}>
        <div className={css.eyebrow}>{t('page.eyebrow')}</div>
        <h1 className={css.title}>{t('page.title')}</h1>
        <p className={css.subtitle}>{t('page.subtitle')}</p>
        {chart && <div className={css.meta}>{t('page.chartFor', { name: chart.meta.name })} · {chart.meta.birthDate} {chart.meta.birthTime.slice(0, 5)} · {chart.meta.birthPlace}</div>}
      </header>

      {query.isError && <div className={css.error}>{t('page.error', { message: query.error instanceof Error ? query.error.message : String(query.error) })}</div>}
      {!data && query.isFetching && <div className={css.center}><VedaanshLoader size={40} message={t('page.loader')} /></div>}

      {data && (
        <div className={cn(css.body, query.isFetching && css.stale)}>
          <p className={css.intro}>{data.birth.text}</p>
          <section className={css.controls}>
            <div className={css.controlRow}>
              <label className={css.field}>
                <span>{t('check.date')}</span>
                <input type="date" className="input" value={date} onChange={(e) => { setDate(e.target.value); setPick(null) }} />
              </label>
              {date && <button type="button" className={css.chip} onClick={() => { setDate(''); setPick(null) }}>{t('check.clear')}</button>}
            </div>
            <div className={css.controlRow}>
              <span className={css.controlLabel}>{t('check.kind')}</span>
              <div className={css.chips} role="radiogroup" aria-label={t('check.kind')}>
                {KINDS.map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={kind === k} className={cn(css.chip, kind === k && css.chipOn)} onClick={() => setKind(k)}>
                    {t(`kinds.${k}`)}
                  </button>
                ))}
              </div>
            </div>
            <p className={css.hint}>{t('check.hint')}</p>
          </section>
          <nav className={css.tabs} role="tablist">
            {TABS.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={cn(css.tab, tab === id && css.tabOn)} onClick={() => setTab(id)}>
                {t(`tabs.${id}`)}
              </button>
            ))}
          </nav>

          {tab === 'check' && (
            <div className={css.stack}>
              {data.event ? <EventCheck lab={data} /> : (
                <>
                  {date && <p className={css.muted}>{t('check.outOfRange')}</p>}
                  {data.now && <Moment m={data.now} title={t('check.today')} />}
                </>
              )}
            </div>
          )}
          {tab === 'charts' && <Charts lab={data} pick={pick} onPick={setPick} />}
          {tab === 'timeline' && <Timeline lab={data} onTurn={(id) => { setPick(id); setTab('charts') }} />}
          {tab === 'yoginis' && <Yoginis lab={data} />}
          {tab === 'table' && <Table lab={data} />}
          {tab === 'method' && <Method lab={data} />}
          {tab === 'notes' && <Notes lab={data} />}
        </div>
      )}
    </div>
  )
}

export function Charts({ lab, pick = null, onPick }: { lab: YoginiLabResponse; pick?: string | null; onPick?: (id: string | null) => void }) {
  const t = useTranslations('yoginiLab')
  const { chart } = useChart()
  const v = lab.view
  const m = lab.event ?? lab.now
  const segs = lab.timeline.flatMap((row) => row.segments.map((sg) => ({ row, sg })))
  const chosen = pick ? segs.find((x) => x.sg.id === pick) ?? null : null
  const card = (tag: string, title: string, node: ReactNode, caption?: string) => (
    <div className={css.card}>
      <h3 className={css.cardTitle}><span className={css.pill}>{tag}</span>{title}</h3>
      {caption && <p className={css.small}>{caption}</p>}
      <div className={css.chartBox}>{node}</div>
    </div>
  )
  return (
    <div className={css.stack}>
      <div className={css.grid3}>
        {card('D1', t('charts.d1'), <ChakraSelector ascRashi={v.d1.asc} grahas={v.d1.grahas} vargaName="D1" moonNakIndex={v.moonNak} defaultStyle="north" size={300} />)}
        {v.d9 && card('D9', t('charts.d9'), <ChakraSelector ascRashi={v.d9.asc} grahas={v.d9.grahas} vargaName="D9" moonNakIndex={v.moonNak} defaultStyle="north" size={300} />)}
        {chosen
          ? card(t('charts.yoginiTag'), t('charts.yogini', { sign: chosen.sg.sign }),
            <ChakraSelector ascRashi={chosen.sg.rashi as Rashi} grahas={v.d1.grahas} vargaName="D1" moonNakIndex={v.moonNak} defaultStyle="north" size={300} highlightHouses={chosen.sg.houses} />,
            t('charts.segmentCaption', { from: chosen.sg.from, to: chosen.sg.to, why: chosen.sg.why }))
          : m && card(t('charts.yoginiTag'), t('charts.yogini', { sign: m.lagna.sign }),
            <ChakraSelector ascRashi={m.lagna.rashi as Rashi} grahas={v.d1.grahas} vargaName="D1" moonNakIndex={v.moonNak} defaultStyle="north" size={300} highlightHouses={m.houses} />,
            t('charts.yoginiCaption', { date: m.date, nak: m.lagna.nakshatra, phase: m.lagna.phase, md: m.md.yogini ?? m.md.planet, ad: m.ad?.yogini ?? '—' }))}
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('charts.pickTitle')}</h3>
        <p className={css.small}>{t('charts.pickHint')}</p>
        <div className={cn(css.chips, css.gapTop)} role="radiogroup" aria-label={t('charts.pickTitle')}>
          <button type="button" role="radio" aria-checked={!chosen} className={cn(css.chip, !chosen && css.chipOn)} onClick={() => onPick?.(null)}>
            {t('charts.followDate')}
          </button>
          {segs.map(({ row, sg }) => (
            <button key={sg.id} type="button" role="radio" aria-checked={chosen?.sg.id === sg.id} title={sg.why}
              className={cn(css.chip, chosen?.sg.id === sg.id && css.chipOn, sg.current && css.chipNow)} onClick={() => onPick?.(sg.id)}>
              {t('charts.segment', { yogini: row.yogini, planet: row.planet, from: sg.ageFrom, to: sg.ageTo, sign: sg.sign })}
            </button>
          ))}
        </div>
        {chosen && <p className={css.text}>{chosen.sg.text}</p>}
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('charts.dasha')}</h3>
        <p className={css.small}>{t('charts.dashaHint')}</p>
        {chart && v.yogini.length > 0
          ? <DashaTree nodes={v.yogini} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} maxDepth={3} lazyExpand={false} asOf={m ? new Date(`${m.date}T12:00:00Z`) : undefined} />
          : <p className={css.muted}>{t('charts.noDasha')}</p>}
      </div>
    </div>
  )
}

function DashaLine({ label, d }: { label: string; d: DashaRead }) {
  return (
    <li>
      <strong>{label}: {d.yogini ? `${d.yogini} (${d.planet})` : d.planet}</strong> <span className={css.muted}>{d.start} → {d.end}</span>
      <div>{d.read.text}</div>
    </li>
  )
}

export function Moment({ m, title }: { m: YoginiMoment; title: string }) {
  const t = useTranslations('yoginiLab')
  const L = m.lagna
  return (
    <div className={css.grid2}>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{title} · {t('moment.yogini')}</h3>
        <p className={css.text}>{t('moment.when', { date: m.date, age: m.age, phase: L.phase })}</p>
        <p className={css.text}>{t('moment.lagna', { nak: L.nakshatra, no: L.nakshatraNo, sign: L.sign })}</p>
        {L.signs.length > 1 && <p className={css.small}>{t('moment.split', { a: L.signs[0]!, b: L.signs[1]!, date: L.switchDate ?? '' })}</p>}
        <ul className={css.list}>
          <DashaLine label={t('moment.md')} d={m.md} />
          {m.ad && <DashaLine label={t('moment.ad')} d={m.ad} />}
        </ul>
        <p className={css.small}>{t('moment.houses', { h: m.houses.join(', ') })}</p>
      </div>
      {m.vim && (
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('moment.vim', { sign: m.vim.lagna })}</h3>
          <ul className={css.list}>
            <DashaLine label={t('moment.md')} d={m.vim.md} />
            {m.vim.ad && <DashaLine label={t('moment.ad')} d={m.vim.ad} />}
          </ul>
          <p className={css.small}>{t('moment.houses', { h: m.vim.houses.join(', ') })}</p>
        </div>
      )}
    </div>
  )
}

function MatchCard({ title, m }: { title: string; m: SystemMatch }) {
  const t = useTranslations('yoginiLab')
  return (
    <div className={cn(css.card, m.matched ? css.sPass : css.sFail, css.toned)}>
      <h3 className={css.cardTitle}>{title} <span className={css.pill}>{t(m.matched ? 'check.matched' : 'check.notMatched')}</span></h3>
      <ul className={css.list}>{m.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
    </div>
  )
}

export function EventCheck({ lab }: { lab: YoginiLab }) {
  const t = useTranslations('yoginiLab')
  const e = lab.event!
  const cls = e.verdict === 'both' ? css.sPass : e.verdict === 'one' ? css.sWarn : css.sFail
  return (
    <div className={css.stack}>
      <div className={cn(css.card, cls, css.toned)}>
        <h3 className={css.cardTitle}>{t(`kinds.${e.kind}`)} · {e.date} <span className={css.pill}>{t(`verdict.${e.verdict}`)}</span></h3>
        <p className={css.text}>{e.verdictText}</p>
        <p className={css.small}>{e.expected}</p>
      </div>
      <div className={css.grid2}>
        <MatchCard title={t('check.yoginiSystem')} m={e.yogini} />
        <MatchCard title={t('check.vimSystem')} m={e.vimshottari} />
      </div>
      <Moment m={e} title={e.date} />
    </div>
  )
}

export function Timeline({ lab, onTurn }: { lab: YoginiLab; onTurn?: (segmentId: string) => void }) {
  const t = useTranslations('yoginiLab')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('timeline.intro')}</p>
      {lab.timeline.map((row) => (
        <details key={row.start} className={cn(css.card, NATURE_CLASS[row.nature], css.toned)} open={row.current}>
          <summary className={css.summary}>
            <strong>{row.yogini} ({row.planet})</strong> · {row.start} → {row.end} · {t('timeline.age', { from: row.ageFrom, to: row.ageTo })}
            {row.current && <span className={css.pill}>{t('timeline.now')}</span>}
          </summary>
          <ul className={css.list}>
            {row.segments.map((s) => (
              <li key={s.id}>
                <span className={css.muted}>{s.from} → {s.to}</span> — {s.why} {s.text}
                {onTurn && <> <button type="button" className={css.linkBtn} onClick={() => onTurn(s.id)}>{t('timeline.turn')}</button></>}
              </li>
            ))}
          </ul>
          {row.antar.length > 0 && (
            <div className={css.tableWrap}>
              <table className={css.table}>
                <thead><tr><th>{t('timeline.antar')}</th><th>{t('timeline.dates')}</th><th>{t('timeline.lagna')}</th><th>{t('timeline.reading')}</th></tr></thead>
                <tbody>
                  {row.antar.map((a) => (
                    <tr key={a.start} className={a.current ? css.rowOn : undefined}>
                      <td>{a.yogini} ({a.planet})</td>
                      <td className={css.nowrap}>{a.start} → {a.end}</td>
                      <td>{a.sign}</td>
                      <td>{a.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </details>
      ))}
    </div>
  )
}

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

export function Yoginis({ lab }: { lab: YoginiLab }) {
  const t = useTranslations('yoginiLab')
  const block = (title: string, xs: string[]) => xs.length > 0 && (
    <>
      <h4 className={css.subTitle}>{title}</h4>
      <ul className={css.list}>{xs.map((x) => <li key={x}>{x}</li>)}</ul>
    </>
  )
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('yoginis.intro')}</p>
      <div className={css.grid2}>
        {lab.yoginis.map((y) => (
          <div key={y.id} className={cn(css.card, NATURE_CLASS[y.nature], css.toned)}>
            <h3 className={css.cardTitle}>
              {y.name} · {y.planet} · {t('yoginis.years', { n: y.years })} <span className={css.pill}>{t(`nature.${y.nature}`)}</span>
            </h3>
            <p className={css.text}><strong>{y.theme}</strong> — {y.summary}</p>
            <p className={css.small}>{t('yoginis.rank', { n: y.rank })} · {y.natal}</p>
            <p className={css.small}>{y.nakshatras.map((n) => t('yoginis.phaseNak', { phase: n.phase, name: n.name, no: n.no, signs: n.signs })).join(' · ')}</p>
            {block(t('yoginis.positive'), y.positive)}
            {block(t('yoginis.mind'), y.mind)}
            {block(t('yoginis.negative'), [...y.negative, ...(y.health ? [`${t('yoginis.health')}: ${y.health}`] : []), ...(y.risks ? [`${t('yoginis.risks')}: ${y.risks}`] : [])])}
            {block(t('yoginis.triggers'), [...y.triggers, ...y.events])}
            <h4 className={css.subTitle}>{t('yoginis.ratings')}</h4>
            <ul className={css.list}>
              {y.ratings.map((r) => <li key={r.area}>{t(`areas.${r.area}`)}: <span className={css.stars}>{stars(r.stars)}</span>{r.note ? ` (${r.note})` : ''}</li>)}
            </ul>
            {block(t('yoginis.classNotes'), y.classNotes)}
          </div>
        ))}
      </div>
    </div>
  )
}

export function Table({ lab }: { lab: YoginiLab }) {
  const t = useTranslations('yoginiLab')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('table.intro')}</p>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead>
            <tr>
              <th>#</th><th>{t('table.nakshatra')}</th><th>{t('table.from')}</th><th>{t('table.to')}</th><th>{t('table.signs')}</th>
              <th>{t('table.yogini')}</th><th>{t('table.years')}</th><th>{t('table.vim')}</th><th>{t('table.years')}</th><th>{t('table.phase')}</th>
            </tr>
          </thead>
          <tbody>
            {lab.table.map((r) => (
              <tr key={r.no} className={r.birth ? css.rowOn : undefined}>
                <td>{r.no}</td><td>{r.nakshatra}{r.birth ? ` · ${t('table.birth')}` : ''}</td><td>{r.from}</td><td>{r.to}</td><td>{r.signs}</td>
                <td>{r.yogini} ({r.planet})</td><td>{r.years}</td><td>{r.vimPlanet}</td><td>{r.vimYears}</td><td>{r.phase}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Method({ lab }: { lab: YoginiLab }) {
  const t = useTranslations('yoginiLab')
  return (
    <div className={css.stack}>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('method.steps')}</h3>
        <ol className={css.list}>{lab.method.map((x) => <li key={x}>{x}</li>)}</ol>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('method.houses')}</h3>
        <ul className={css.list}>{lab.houseRules.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('method.examples')}</h3>
        <ul className={css.list}>{lab.examples.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
    </div>
  )
}

export function Notes({ lab }: { lab: YoginiLab }) {
  const t = useTranslations('yoginiLab')
  return (
    <div className={css.stack}>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('notes.rules')}</h3>
        <ul className={css.list}>{lab.rules.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('notes.yuddha')}</h3>
        {lab.yuddha.length ? <ul className={css.list}>{lab.yuddha.map((x) => <li key={x}>{x}</li>)}</ul> : <p className={css.muted}>{t('notes.noYuddha')}</p>}
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('notes.friendship')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('notes.planet')}</th><th>{t('notes.friends')}</th><th>{t('notes.neutral')}</th><th>{t('notes.enemies')}</th></tr></thead>
            <tbody>{lab.friendship.map((f) => <tr key={f.planet}><td>{f.planet}</td><td>{f.friends}</td><td>{f.neutral}</td><td>{f.enemies}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('notes.data')}</h3>
        <ul className={css.list}>{lab.dataNotes.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
    </div>
  )
}
