'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/rashiYatra/RashiYatraPage.tsx
//  /rashi-yatra — Rashi Yatra lab for power users and admins: the
//  twelve rashis as life stages on the seven-year age arc, the stage
//  running now, planets in each stage, how every planet delivers
//  through its sign's stage, the classical yogas taught alongside and
//  the notes library. The reading is built on the server; the role is
//  checked here for the UI and again on the server (MongoDB) before
//  anything is sent.
// ─────────────────────────────────────────────────────────────

import { useState, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { useChart } from '@/components/providers/ChartProvider'
import { ChartRequiredPrompt } from '@/components/ui/ChartRequiredPrompt'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { useLang } from '@/i18n/useLang'
import { canSeeStudyTools } from '@/lib/security/roles'
import { ChakraSelector } from '@/features/chakra/ChakraSelector'
import { cn } from '@/lib/ui/cn'
import type { LibrarySection, NoteBlock, PlanetChip, RashiYatraLabResponse, TimeState, Tone } from '@/lib/engine/rashiYatra'
import { useRashiYatraLab } from '@/features/rashiYatra/queries'
import css from './RashiYatraPage.module.css'

type Tab = 'overview' | 'stages' | 'ageArc' | 'delivery' | 'yogas' | 'notes'
const TABS: Tab[] = ['overview', 'stages', 'ageArc', 'delivery', 'yogas', 'notes']

const TONE: Record<Tone, string> = { pass: css.sPass!, warn: css.sWarn!, fail: css.sFail!, info: css.sInfo! }
const TIME: Record<TimeState, string | undefined> = { past: undefined, current: css.cardOn, future: css.future }

export default function RashiYatraPage() {
  const t = useTranslations('rashiYatra')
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
  const t = useTranslations('rashiYatra')
  const { chart } = useChart()
  const { lang } = useLang()
  const [asOf, setAsOf] = useState('')
  const [tab, setTab] = useState<Tab>('overview')
  const query = useRashiYatraLab(chart, lang, asOf || null, true)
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
          <section className={css.controls}>
            <div className={css.controlRow}>
              <label className={css.field}>
                <span>{t('page.asOf')}</span>
                <input type="date" className="input" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
              </label>
              {asOf && <button type="button" className={css.chip} onClick={() => setAsOf('')}>{t('page.today')}</button>}
              <span className={css.hint}>{t('page.asOfHint', { date: data.asOf, age: data.overview.age })}</span>
            </div>
          </section>
          <nav className={css.tabs} role="tablist" aria-label={t('page.title')}>
            {TABS.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={cn(css.tab, tab === id && css.tabOn)} onClick={() => setTab(id)}>
                {t(`tabs.${id}`)}
              </button>
            ))}
          </nav>

          {tab === 'overview' && <Overview lab={data} onOpen={setTab} />}
          {tab === 'stages' && <Stages lab={data} />}
          {tab === 'ageArc' && <AgeArcTab lab={data} />}
          {tab === 'delivery' && <Delivery lab={data} />}
          {tab === 'yogas' && <Yogas lab={data} />}
          {tab === 'notes' && <Notes lab={data} />}
        </div>
      )}
    </div>
  )
}

// ── Helpers ──

function Card({ title, tone, pill, className, children }: { title: ReactNode; tone?: string; pill?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn(css.card, tone, tone && css.toned, className)}>
      <h3 className={css.cardTitle}>{title}{pill && <span className={css.pill}>{pill}</span>}</h3>
      {children}
    </div>
  )
}

function List({ items }: { items: string[] }) {
  if (!items.length) return null
  return <ul className={css.list}>{items.map((x, i) => <li key={`${i}-${x.slice(0, 24)}`}>{x}</li>)}</ul>
}

function Planets({ items }: { items: PlanetChip[] }) {
  const t = useTranslations('rashiYatra')
  if (!items.length) return <span className={css.muted}>{t('stages.empty')}</span>
  return <span className={css.planets}>{items.map((p) => <span key={p.id} className={css.planet}>{p.name}</span>)}</span>
}

// ── Overview ──

export function Overview({ lab, onOpen }: { lab: RashiYatraLabResponse; onOpen?: (tab: Tab) => void }) {
  const t = useTranslations('rashiYatra')
  const o = lab.overview
  const s = o.currentStage
  return (
    <div className={css.stack}>
      <section aria-labelledby="ry-path">
        <h2 id="ry-path" className={css.groupTitle}>{t('overview.path')}</h2>
        <p className={css.intro}>{t('overview.pathIntro')}</p>
        <ol className={css.path}>
          {o.path.map((p, i) => (
            <li key={p.id}>
              <button type="button" className={css.pathStep} onClick={() => onOpen?.(p.id)} disabled={!onOpen}>
                <span className={css.stepNo}>{i + 1}</span>
                <span className={css.pathText}><strong>{t(`overview.step.${p.id}`)}</strong><span className={css.small}>{p.hint}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <div className={css.grid3}>
        <Card title={t('overview.currentStage')} tone={css.sPass} pill={o.beyondArc ? t('overview.beyond') : s.phaseName}>
          <div className={css.hero}>
            <span className={css.big}>{o.age}</span>
            <span className={css.small}>{t('overview.ageValue')}</span>
          </div>
          <p className={css.text}><strong>{s.signName} · {s.title}</strong></p>
          <p className={css.small}>{t('overview.band', { from: s.ageFrom, to: s.ageTo })} · {t('overview.yearsIn', { n: s.yearsIn, left: s.yearsLeft })}</p>
          <h4 className={css.subTitle}>{t('overview.mind')}</h4>
          <p className={css.quote}>{s.mind}</p>
          <h4 className={css.subTitle}>{t('overview.soul')}</h4>
          <p className={css.quote}>{s.soul}</p>
        </Card>
        <Card title={t('overview.keyPoints')}>
          <dl className={css.dl}>
            <dt>{t('overview.arc')}</dt><dd>{o.currentArc.name} · {o.currentArc.word}</dd>
            <dt>{t('overview.lagna')}</dt><dd>{o.lagna.signName} · {o.lagna.title}</dd>
            <dt>{t('overview.moon')}</dt><dd>{o.moon.signName} · {o.moon.nakshatra} · {o.moon.title}</dd>
            <dt>{t('overview.birthDasha')}</dt><dd>{o.birthDasha ?? '—'}</dd>
          </dl>
          <p className={css.text}>{s.theme}</p>
        </Card>
        <Card title={t('overview.arcTitle')}>
          <p className={css.text}>{o.currentArc.text}</p>
          <p className={css.small}>{t('ageArc.arcRange', { a: o.currentArc.ageFrom, b: o.currentArc.ageTo })}</p>
          <div className={css.gapTop}><Planets items={o.currentArc.planets} /></div>
        </Card>
      </div>
      <Card title={t('overview.reading')}>
        <List items={o.headline} />
      </Card>
    </div>
  )
}

// ── Stages ──

export function Stages({ lab }: { lab: RashiYatraLabResponse }) {
  const t = useTranslations('rashiYatra')
  const v = lab.view
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('stages.intro')}</p>
      <div className={css.stageTop}>
        <div className={css.card}>
          <h3 className={css.cardTitle}><span className={css.pill}>D1</span>{t('stages.chart')}</h3>
          <p className={css.small}>{t('stages.chartHint')}</p>
          <div className={css.chartBox}>
            <ChakraSelector ascRashi={v.ascRashi} grahas={v.grahas} vargaName="D1" moonNakIndex={v.moonNak} defaultStyle="north" size={300} />
          </div>
        </div>
        <Card title={t('stages.legend')}>
          <ul className={css.list}>
            <li><span className={cn(css.dot, css.sPass)} aria-hidden />{t('stages.legendCurrent')}</li>
            <li><span className={cn(css.dot, css.sWarn)} aria-hidden />{t('stages.legendNext')}</li>
            <li><span className={cn(css.dot, css.sInfo)} aria-hidden />{t('stages.legendOther')}</li>
          </ul>
        </Card>
      </div>
      <div className={css.stageGrid}>
        {lab.stages.map((s) => {
          const tags = [s.isLagna && t('stages.lagna'), s.isMoon && t('stages.moon')].filter(Boolean) as string[]
          return (
            <Card key={s.rashi} className={TIME[s.time]} tone={TONE[s.tone]} pill={t(`time.${s.time}`)}
              title={<><span className={css.rank}>{s.rashi}</span>{s.signName}<span className={css.muted}>· {s.title}</span></>}>
              <p className={css.small}>{t('overview.band', { from: s.ageFrom, to: s.ageTo })} · {t('stages.house', { n: s.house })} · {s.phaseName}{tags.length ? ` · ${tags.join(' · ')}` : ''}</p>
              <p className={css.quote}>{s.mind}</p>
              <p className={css.text}><strong>{t('overview.soul')}:</strong> {s.soul}</p>
              <p className={css.text}>{s.theme}</p>
              <p className={css.small}>{s.tendencies.join(' · ')}</p>
              <h4 className={css.subTitle}>{t('stages.planets')}</h4>
              <Planets items={s.planets} />
              {s.planets.length > 0 && <p className={css.small}>{s.delivery}</p>}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

// ── Age arc ──

export function AgeArcTab({ lab }: { lab: RashiYatraLabResponse }) {
  const t = useTranslations('rashiYatra')
  const a = lab.ageArc
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('ageArc.intro', { age: a.age })}</p>
      <h2 className={css.groupTitle}>{t('ageArc.arcs')}</h2>
      <div className={css.grid3}>
        {a.arcs.map((x) => (
          <Card key={x.id} title={x.name} tone={x.current ? css.sPass : undefined} pill={x.current ? t('time.current') : x.word}>
            <p className={css.small}>{t('ageArc.arcRange', { a: x.ageFrom, b: x.ageTo })} · {t('ageArc.planetCount', { n: x.planets.length })}</p>
            <p className={css.text}>{x.text}</p>
            <div className={css.gapTop}><Planets items={x.planets} /></div>
          </Card>
        ))}
      </div>
      <h2 className={css.groupTitle}>{t('ageArc.timeline')}</h2>
      <div className={css.card}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('ageArc.band')}</th><th>{t('ageArc.sign')}</th><th>{t('ageArc.phase')}</th><th>{t('ageArc.mind')}</th><th>{t('ageArc.soul')}</th><th>{t('ageArc.planets')}</th></tr></thead>
            <tbody>
              {a.bands.map((b) => (
                <tr key={b.rashi} className={cn(b.time === 'current' && css.rowOn, b.time === 'future' && css.rowAhead)}>
                  <td className={css.nowrap}>{b.ageFrom}–{b.ageTo}{b.time === 'current' && <span className={css.flag}>{t('time.current')}</span>}</td>
                  <td><strong>{b.signName}</strong><br /><span className={css.muted}>{b.title}</span></td>
                  <td>{b.phaseName}</td>
                  <td>{b.mind}</td>
                  <td>{b.soul}</td>
                  <td>{b.planets.map((p) => p.name).join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {a.beyondArc && <p className={css.small}>{t('ageArc.beyond')}</p>}
      </div>
      <Card title={t('ageArc.whySeven')}>
        <List items={a.whySeven} />
      </Card>
    </div>
  )
}

// ── Delivery ──

export function Delivery({ lab }: { lab: RashiYatraLabResponse }) {
  const t = useTranslations('rashiYatra')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('delivery.intro')}</p>
      <div className={css.grid2}>
        {lab.delivery.map((d) => (
          <Card key={d.id} className={TIME[d.time]} tone={TONE[d.tone]} pill={d.matchesNow ? t('delivery.live') : t(`time.${d.time}`)}
            title={<>{d.name}<span className={css.muted}>· {d.signName} · {d.stage}</span></>}>
            <p className={css.small}>
              {t('overview.band', { from: d.ageFrom, to: d.ageTo })} · {t('stages.house', { n: d.house })}
              {d.dignity ? ` · ${d.dignity}` : ''}{d.retro ? ` · ${t('delivery.retro')}` : ''}
            </p>
            <p className={css.text}>{d.read}</p>
            <p className={css.text}>{d.delivery}</p>
            <div className={css.versus}>
              <div><h4 className={css.subTitle}>{t('overview.mind')}</h4><p className={css.text}>{d.mind}</p></div>
              <div><h4 className={css.subTitle}>{t('overview.soul')}</h4><p className={css.text}>{d.soul}</p></div>
            </div>
            <p className={css.small}>{d.note}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}

// ── Yogas ──

export function Yogas({ lab }: { lab: RashiYatraLabResponse }) {
  const t = useTranslations('rashiYatra')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('yogas.intro')}</p>
      <Card title={t('yogas.teaching')}>
        <List items={lab.yogas.teaching} />
      </Card>
      {lab.yogas.groups.map((g) => (
        <section key={g.id} className={css.stack} aria-label={g.title}>
          <h2 className={css.groupTitle}>{g.title} <span className={css.muted}>({t('yogas.found', { n: g.items.length })})</span></h2>
          <p className={css.intro}>{g.intro}</p>
          <details className={css.card}>
            <summary className={css.summary}>{t('yogas.rules')}</summary>
            <List items={g.rules} />
          </details>
          {g.items.length === 0 && <p className={css.muted}>{t('yogas.none')}</p>}
          {g.items.length > 0 && (
            <div className={css.grid2}>
              {g.items.map((y) => (
                <Card key={y.id} title={<>{y.name}<span className={css.muted}>{y.sanskrit}</span></>} tone={y.caution ? css.sWarn : y.strength === 'strong' ? css.sPass : css.sInfo}
                  pill={y.caution ? t('yogas.caution') : t(`strength.${y.strength}`)}>
                  <p className={css.text}>{y.effect}</p>
                  {y.description && y.description !== y.effect && <p className={css.small}>{y.description}</p>}
                  <dl className={css.dl}>
                    <dt>{t('yogas.planets')}</dt><dd>{y.planets.join(', ') || '—'}</dd>
                    <dt>{t('yogas.houses')}</dt><dd>{y.houses.join(', ') || '—'}</dd>
                  </dl>
                </Card>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}

// ── Notes ──

export function Notes({ lab }: { lab: RashiYatraLabResponse }) {
  const t = useTranslations('rashiYatra')
  const [open, setOpen] = useState<string>('all')
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const sections = lab.library
    .filter((s) => query || open === 'all' || s.id === open)
    .map((s) => (query ? filterSection(s, query) : s))
    .filter((s): s is LibrarySection => !!s)
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('notes.intro', { n: lab.library.length })}</p>
      <div className={css.notesBar}>
        <input type="search" className={css.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('notes.search')} aria-label={t('notes.search')} />
        <div className={cn(css.chips, css.notesChips)} role="tablist" aria-label={t('notes.sections')}>
          <button type="button" role="tab" aria-selected={open === 'all'} className={cn(css.chip, open === 'all' && !query && css.chipOn)} onClick={() => { setOpen('all'); setQ('') }}>{t('notes.all')}</button>
          {lab.library.map((s) => (
            <button key={s.id} type="button" role="tab" aria-selected={open === s.id} className={cn(css.chip, open === s.id && !query && css.chipOn)} onClick={() => { setOpen(s.id); setQ('') }}>{s.title}</button>
          ))}
        </div>
      </div>
      {sections.length === 0 && <p className={css.muted}>{t('notes.noMatch')}</p>}
      {sections.map((s) => (
        <section key={s.id} id={`notes-${s.id}`} className={css.noteSection}>
          <h3 className={css.groupTitle}>{s.title}</h3>
          {s.intro && <p className={css.intro}>{s.intro}</p>}
          {s.blocks.map((b, i) => <NoteBlockView key={`${s.id}-${i}`} block={b} />)}
        </section>
      ))}
    </div>
  )
}

const has = (x: string, q: string) => x.toLowerCase().includes(q)

/** Keep only the rows, items and branches that mention the search text (a matching title keeps the whole block). */
function filterSection(s: LibrarySection, q: string): LibrarySection | null {
  if (has(s.title, q)) return s
  const blocks = s.blocks.flatMap((b): NoteBlock[] => {
    if (b.title && has(b.title, q)) return [b]
    switch (b.kind) {
      case 'list': { const items = b.items.filter((x) => has(x, q)); return items.length ? [{ ...b, items }] : [] }
      case 'table': { const rows = b.rows.filter((r) => r.some((x) => has(x, q))); return rows.length ? [{ ...b, rows }] : [] }
      case 'mindmap': {
        if (has(b.root, q)) return [b]
        const branches = b.branches.filter((br) => has(br.label, q) || br.items.some((x) => has(x, q)))
        return branches.length ? [{ ...b, branches }] : []
      }
      case 'callout': return has(b.text, q) ? [b] : []
      case 'cases': { const items = b.items.filter((x) => has(x.title, q) || has(x.text, q)); return items.length ? [{ ...b, items }] : [] }
    }
  })
  return blocks.length ? { ...s, blocks } : null
}

function NoteBlockView({ block: b }: { block: NoteBlock }) {
  const title = b.title ? <h4 className={css.blockTitle}>{b.title}</h4> : null
  switch (b.kind) {
    case 'list':
      return <div className={css.card}>{title}<List items={b.items} /></div>
    case 'callout':
      return <div className={cn(css.card, css.toned, b.tone === 'warn' ? css.sWarn : css.sInfo)}>{title}<p className={css.text}>{b.text}</p></div>
    case 'table':
      return (
        <div className={css.card}>
          {title}
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr>{b.head.map((x, j) => <th key={j}>{x}</th>)}</tr></thead>
              <tbody>{b.rows.map((r, i) => <tr key={`${i}-${r[0]}`}>{r.map((x, j) => <td key={j}>{j === 0 && b.head.length > 2 ? <strong>{x}</strong> : x}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </div>
      )
    case 'mindmap':
      return (
        <div className={css.card}>
          {title}
          <div className={css.mindmap}>
            <div className={css.mmRoot}>{b.root}</div>
            <div className={css.mmBranches}>
              {b.branches.map((br) => (
                <div key={br.label} className={css.mmBranch}>
                  <div className={css.mmLabel}>{br.label}</div>
                  <ul className={css.mmItems}>{br.items.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )
    case 'cases':
      return <div className={css.grid2}>{b.items.map((c) => <Card key={c.title} title={c.title}><p className={css.text}>{c.text}</p></Card>)}</div>
  }
}
