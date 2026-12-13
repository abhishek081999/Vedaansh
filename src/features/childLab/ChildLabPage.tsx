'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/childLab/ChildLabPage.tsx
//  /child-lab — Child (Santaan) lab for power users and admins: the
//  promise in D1, D9, D7 and the Moon chart, the soul of the child,
//  each child in D7, beej / kshetra sphuta and fertility, blessing and
//  curse yogas with remedies, adoption, timing windows, a spouse chart
//  and the notes library. The reading is built on the server; the role
//  is checked here for the UI and again on the server (MongoDB).
// ─────────────────────────────────────────────────────────────

import dynamic from 'next/dynamic'
import { useState, type ReactNode } from 'react'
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
import type { Check, ChildKind, ChildLabResponse, Finding, LibrarySection, NoteBlock, SphutaReport, Tone, Verdict, YogaRow } from '@/lib/engine/childLab'
import { useChildLab, type SpouseBirth } from '@/features/childLab/queries'
import css from './ChildLabPage.module.css'

const SavedChartSelector = dynamic(() => import('@/features/charts/SavedChartSelector').then((m) => m.SavedChartSelector), { ssr: false })

type Tab = 'overview' | 'charts' | 'promise' | 'soul' | 'children' | 'fertility' | 'yogas' | 'adoption' | 'timing' | 'spouse' | 'notes'
const TABS: Tab[] = ['overview', 'charts', 'promise', 'soul', 'children', 'fertility', 'yogas', 'adoption', 'timing', 'spouse', 'notes']

const TONE: Record<Tone, string> = { pass: css.sPass!, warn: css.sWarn!, fail: css.sFail!, info: css.sInfo! }
const KIND: Record<ChildKind, string> = { blessing: css.sPass!, neutral: css.sInfo!, debt: css.sWarn!, transform: css.kTrans! }
const VERDICT: Record<Verdict, string> = { strong: css.sPass!, good: css.sPass!, delayed: css.sWarn!, heavy: css.sFail! }

export default function ChildLabPage() {
  const t = useTranslations('childLab')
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
  const t = useTranslations('childLab')
  const { chart } = useChart()
  const { lang } = useLang()
  const [asOf, setAsOf] = useState('')
  const [spouse, setSpouse] = useState<SpouseBirth | null>(null)
  const [picking, setPicking] = useState(false)
  const [tab, setTab] = useState<Tab>('overview')
  const query = useChildLab(chart, lang, asOf || null, spouse, true)
  const data = query.data
  const pickSpouse = () => setPicking(true)
  const flipGender = () => setSpouse((s) => (s ? { ...s, gender: s.gender === 'female' ? 'male' : 'female' } : s))

  return (
    <div className={cn(css.root, 'fade-up')}>
      <header className={css.header}>
        <div className={css.eyebrow}>{t('page.eyebrow')}</div>
        <h1 className={css.title}>{t('page.title')}</h1>
        <p className={css.subtitle}>{t('page.subtitle')}</p>
        {chart && <div className={css.meta}>{t('page.chartFor', { name: chart.meta.name })} · {chart.meta.birthDate} {chart.meta.birthTime.slice(0, 5)} · {chart.meta.birthPlace}</div>}
      </header>

      {picking && (
        <SavedChartSelector
          onClose={() => setPicking(false)}
          onSelect={(c) => {
            setPicking(false)
            const g = chart?.meta.gender === 'female' ? 'male' : chart?.meta.gender === 'male' ? 'female' : undefined
            setSpouse({ name: c.name, birthDate: c.birthDate, birthTime: c.birthTime, birthPlace: c.birthPlace, latitude: c.latitude, longitude: c.longitude, timezone: c.timezone, gender: g })
            setTab('spouse')
          }}
        />
      )}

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
              <div className={css.field}>
                <span>{t('page.spouse')}</span>
                <div className={css.chips}>
                  <button type="button" className={cn(css.chip, spouse && css.chipOn)} onClick={pickSpouse}>{spouse ? spouse.name : t('page.pickSpouse')}</button>
                  {spouse && (
                    <button type="button" className={css.chip} onClick={flipGender} aria-label={t('page.spouseGenderLabel')}>
                      {t(`page.gender.${spouse.gender === 'female' ? 'female' : spouse.gender === 'male' ? 'male' : 'unknown'}`)}
                    </button>
                  )}
                  {spouse && <button type="button" className={css.chip} onClick={() => setSpouse(null)} aria-label={t('page.clearSpouse')}>×</button>}
                </div>
              </div>
            </div>
            <p className={css.hint}>{t('page.asOfHint', { date: data.asOf })}</p>
          </section>
          <nav className={css.tabs} role="tablist" aria-label={t('page.title')}>
            {TABS.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={cn(css.tab, tab === id && css.tabOn)} onClick={() => setTab(id)}>
                {t(`tabs.${id}`)}
              </button>
            ))}
          </nav>

          {tab === 'overview' && <Overview lab={data} onOpen={setTab} />}
          {tab === 'charts' && <Charts lab={data} />}
          {tab === 'promise' && <PromiseTab lab={data} />}
          {tab === 'soul' && <Soul lab={data} />}
          {tab === 'children' && <Children lab={data} />}
          {tab === 'fertility' && <Fertility lab={data} />}
          {tab === 'yogas' && <Yogas lab={data} />}
          {tab === 'adoption' && <Adoption lab={data} />}
          {tab === 'timing' && <Timing lab={data} />}
          {tab === 'spouse' && <Spouse lab={data} onPick={pickSpouse} />}
          {tab === 'notes' && <Notes lab={data} />}
        </div>
      )}
    </div>
  )
}

// ── Helpers ──

function Card({ title, tone, pill, children }: { title: ReactNode; tone?: string; pill?: string; children: ReactNode }) {
  return (
    <div className={cn(css.card, tone, tone && css.toned)}>
      <h3 className={css.cardTitle}>{title}{pill && <span className={css.pill}>{pill}</span>}</h3>
      {children}
    </div>
  )
}

function List({ items }: { items: string[] }) {
  if (!items.length) return null
  return <ul className={css.list}>{items.map((x, i) => <li key={`${i}-${x.slice(0, 24)}`}>{x}</li>)}</ul>
}

function Findings({ items }: { items: Finding[] }) {
  if (!items.length) return null
  return (
    <ul className={css.findings}>
      {items.map((f, i) => <li key={`${i}-${f.text.slice(0, 24)}`} className={cn(css.finding, TONE[f.tone])}><span className={css.dot} aria-hidden />{f.text}</li>)}
    </ul>
  )
}

function Checks({ items }: { items: Check[] }) {
  const t = useTranslations('childLab')
  if (!items.length) return <p className={css.muted}>{t('common.none')}</p>
  return (
    <div className={css.grid2}>
      {items.map((c) => (
        <Card key={c.id} title={c.label} tone={TONE[c.tone]} pill={t(`tone.${c.tone}`)}>
          <p className={css.text}>{c.text}</p>
        </Card>
      ))}
    </div>
  )
}

function Meter({ value, max, tone }: { value: number; max: number; tone?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return <div className={cn(css.meter, tone)} aria-hidden><span style={{ width: `${pct}%` }} /></div>
}

// ── Overview ──

export function Overview({ lab, onOpen }: { lab: ChildLabResponse; onOpen?: (tab: Tab) => void }) {
  const t = useTranslations('childLab')
  const o = lab.overview
  const m = lab.timing.moment
  const metBad = [...lab.yogas.curse, ...lab.yogas.spirit].filter((y) => y.met).length
  const metGood = lab.yogas.blessing.filter((y) => y.met).length
  const steps: { id: Tab; title: string; hint: string }[] = [
    { id: 'promise', title: t('overview.step.promise'), hint: o.verdictName },
    { id: 'soul', title: t('overview.step.soul'), hint: o.type },
    { id: 'children', title: t('overview.step.children'), hint: lab.children.rows.slice(0, 3).map((r) => `${r.n}: ${r.kindName}`).join(' · ') },
    { id: 'fertility', title: t('overview.step.fertility'), hint: lab.fertility.sphuta.map((s) => `${s.signName} ${s.degree}`).join(' · ') },
    { id: 'yogas', title: t('overview.step.yogas'), hint: t('overview.step.yogasHint', { good: metGood, bad: metBad }) },
    { id: 'adoption', title: t('overview.step.adoption'), hint: t('overview.step.adoptionHint', { n: lab.adoption.coreMet }) },
    { id: 'timing', title: t('overview.step.timing'), hint: lab.timing.text },
    { id: 'notes', title: t('overview.step.notes'), hint: t('overview.step.notesHint', { n: lab.library.length }) },
  ]
  return (
    <div className={css.stack}>
      <section aria-labelledby="cl-path">
        <h2 id="cl-path" className={css.groupTitle}>{t('overview.path')}</h2>
        <p className={css.intro}>{t('overview.pathIntro')}</p>
        <ol className={css.path}>
          {steps.map((s, i) => (
            <li key={s.id}>
              <button type="button" className={css.pathStep} onClick={() => onOpen?.(s.id)} disabled={!onOpen}>
                <span className={css.stepNo}>{i + 1}</span>
                <span className={css.pathText}><strong>{s.title}</strong><span className={css.small}>{s.hint}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <div className={css.grid3}>
        <Card title={t('overview.keyPoints')}>
          <dl className={css.dl}>
            <dt>{t('overview.lagna')}</dt><dd>{o.lagna}</dd>
            <dt>{t('overview.fifth')}</dt><dd>{o.fifth}</dd>
            <dt>{t('overview.fifthLord')}</dt><dd>{o.fifthLord}</dd>
            <dt>{t('overview.jupiter')}</dt><dd>{o.jupiter}</dd>
            <dt>{t('overview.moon')}</dt><dd>{o.moon}</dd>
            <dt>{t('overview.d7Lagna')}</dt><dd>{o.d7Lagna}</dd>
          </dl>
        </Card>
        <Card title={t('overview.verdict')} tone={VERDICT[o.verdict]} pill={o.verdictName}>
          <p className={css.text}>{lab.promise.text}</p>
          <p className={css.small}>{t('overview.type', { type: o.type })}</p>
        </Card>
        <Card title={t('overview.now', { date: lab.asOf })}>
          <ul className={css.list}>
            {m.periods.map((p) => <li key={p.level}><strong>{p.level}:</strong> {p.lord}{p.role ? <span className={css.muted}> — {p.role}</span> : null} <span className={css.muted}>({p.start} → {p.end})</span></li>)}
          </ul>
          <p className={css.text}>{lab.timing.text}</p>
        </Card>
      </div>
      <Card title={t('overview.reading')}>
        <List items={o.headline} />
      </Card>
    </div>
  )
}

// ── Charts ──

export function Charts({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const { chart } = useChart()
  const v = lab.view
  return (
    <div className={css.stack}>
      <div className={css.grid3}>
        {v.charts.map((c) => (
          <div key={c.id} className={css.card}>
            <h3 className={css.cardTitle}><span className={css.pill}>{c.id}</span>{t(`charts.${c.id}`)}</h3>
            <p className={css.small}>{t(`charts.${c.id}Use`)}</p>
            <div className={css.chartBox}>
              <ChakraSelector ascRashi={c.asc} grahas={c.grahas} vargaName={c.id} moonNakIndex={v.moonNak} defaultStyle="north" size={300} />
            </div>
          </div>
        ))}
      </div>
      {v.partnerCharts.length > 0 && (
        <>
          <h2 className={css.groupTitle}>{t('charts.spouse', { name: lab.partner?.name ?? '' })}</h2>
          <div className={css.grid3}>
            {v.partnerCharts.map((c) => (
              <div key={`p-${c.id}`} className={css.card}>
                <h3 className={css.cardTitle}><span className={css.pill}>{c.id}</span>{t(`charts.${c.id}`)}</h3>
                <div className={css.chartBox}>
                  <ChakraSelector ascRashi={c.asc} grahas={c.grahas} vargaName={c.id} defaultStyle="north" size={300} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('charts.dasha')}</h3>
        <p className={css.small}>{t('charts.dashaHint')}</p>
        {chart && v.vimshottari.length > 0
          ? <DashaTree nodes={v.vimshottari} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} maxDepth={3} lazyExpand={false} asOf={new Date(`${lab.asOf}T12:00:00Z`)} />
          : <p className={css.muted}>{t('charts.noDasha')}</p>}
      </div>
    </div>
  )
}

// ── Promise ──

export function PromiseTab({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const p = lab.promise
  return (
    <div className={css.stack}>
      <Card title={<span className={css.verdict}><span className={css.big}>{p.verdictName}</span></span>} tone={VERDICT[p.verdict]} pill={t('promise.points', { n: p.points })}>
        <p className={css.text}>{p.text}</p>
        <p className={css.small}>{t('promise.intro')}</p>
      </Card>
      <h2 className={css.groupTitle}>{t('promise.layers')}</h2>
      <div className={css.grid2}>
        {p.layers.map((l) => (
          <Card key={l.id} title={l.name} tone={TONE[l.tone]} pill={t(`tone.${l.tone}`)}>
            <p className={css.small}>{l.role}</p>
            <Findings items={l.findings} />
          </Card>
        ))}
      </div>
      <h2 className={css.groupTitle}>{t('promise.factors')}</h2>
      <div className={css.grid2}>
        {p.factors.map((f) => (
          <Card key={f.id} title={f.name} tone={TONE[f.tone]} pill={t(`tone.${f.tone}`)}>
            <p className={css.small}>{f.role}</p>
            <p className={css.text}><strong>{f.place}</strong></p>
            <Findings items={f.findings} />
          </Card>
        ))}
      </div>
      <div className={css.grid2}>
        <Card title={t('promise.chain')}>
          <p className={css.small}>{t('promise.chainHint')}</p>
          <Findings items={p.chain} />
        </Card>
        <Card title={t('promise.delay')} tone={p.delay.length ? css.sWarn : css.sPass}>
          {p.delay.length ? <Findings items={p.delay} /> : <p className={css.muted}>{t('promise.noDelay')}</p>}
        </Card>
      </div>
    </div>
  )
}

// ── Soul ──

export function Soul({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const s = lab.soul
  const max = Math.max(3, ...s.scores.map((x) => x.score))
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('soul.intro')}</p>
      <div className={css.grid2}>
        <Card title={s.typeName} pill={t('soul.likely')}>
          <p className={css.text}>{s.typeText}</p>
          <h4 className={css.subTitle}>{t('soul.kinds')}</h4>
          {s.scores.map((x) => (
            <div key={x.id}>
              <div className={css.typeRow}>
                <span>{x.name}</span>
                <Meter value={x.score} max={max} tone={x.id === s.type ? css.sPass : css.sInfo} />
                <span className={css.score}>{x.score}</span>
              </div>
              {x.reasons.length > 0 && <p className={css.small}>{x.reasons.join(' · ')}</p>}
            </div>
          ))}
        </Card>
        <Card title={t('soul.lord', { p: s.lord.name })}>
          <p className={css.text}><strong>{s.lord.place}</strong></p>
          <p className={css.text}>{s.lord.text}</p>
          <h4 className={css.subTitle}>{t('soul.occupants')}</h4>
          {s.occupants.length ? <List items={s.occupants.map((o) => o.text)} /> : <p className={css.muted}>{t('soul.noOccupants')}</p>}
        </Card>
      </div>
      <Card title={t('soul.naks')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead>
              <tr>
                <th>{t('soul.head.source')}</th><th>{t('soul.head.nakshatra')}</th><th>{t('soul.head.group')}</th>
                <th>{t('soul.head.agenda')}</th><th>{t('soul.head.parent')}</th><th>{t('soul.head.hidden')}</th>
              </tr>
            </thead>
            <tbody>
              {s.naks.map((n) => (
                <tr key={n.source}>
                  <td>{n.source}</td>
                  <td><strong>{n.nakshatra}</strong>{n.rahu && <span className={css.tag}>{t('soul.rahu')}</span>}</td>
                  <td>{n.groupName}</td><td>{n.agenda}</td><td>{n.parent}</td><td>{n.hidden}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className={css.grid2}>
        <Card title={t('soul.karmic')}><Findings items={s.karmic} /></Card>
        <Card title={t('soul.lineage')}><Findings items={s.lineage} /></Card>
      </div>
    </div>
  )
}

// ── Children (D7) ──

export function Children({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const ch = lab.children
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('children.intro', { lagna: ch.lagna })}</p>
      <div className={css.childGrid}>
        {ch.rows.map((r) => (
          <div key={r.n} className={cn(css.card, css.toned, KIND[r.kind])}>
            <h3 className={css.cardTitle}>
              <span className={css.childNo}>{r.n}</span>
              {t('children.child', { n: r.n, house: r.house })}
              <span className={css.pill}>{r.kindName}</span>
              <span className={css.score}>{r.score > 0 ? `+${r.score}` : r.score}</span>
            </h3>
            <dl className={css.dl}>
              <dt>{t('children.sign')}</dt><dd>{r.signName}</dd>
              <dt>{t('children.lord')}</dt><dd>{r.lord} · {r.lordPlace}</dd>
              <dt>{t('children.part')}</dt><dd>{r.part}</dd>
              <dt>{t('children.occupants')}</dt><dd>{r.occupants.length ? r.occupants.join(', ') : '—'}</dd>
            </dl>
            <p className={css.small}>{r.kindText}</p>
            <Findings items={r.reasons} />
          </div>
        ))}
      </div>
      <div className={css.grid2}>
        <Card title={t('children.links')}>{ch.links.length ? <Findings items={ch.links} /> : <p className={css.muted}>{t('children.noLinks')}</p>}</Card>
        <Card title={t('children.flags')}>{ch.flags.length ? <Findings items={ch.flags} /> : <p className={css.muted}>{t('common.none')}</p>}</Card>
      </div>
      <div className={cn(css.card, css.toned, css.sInfo)}><p className={css.text}>{t('children.caveat')}</p></div>
    </div>
  )
}

// ── Fertility ──

function SphutaCard({ s }: { s: SphutaReport }) {
  const t = useTranslations('childLab')
  return (
    <Card title={s.name} tone={TONE[s.tone]} pill={t(`tone.${s.tone}`)}>
      <p className={css.formula}>{s.formula}</p>
      <dl className={css.dl}>
        <dt>{t('fertility.sign')}</dt><dd><strong>{s.signName} {s.degree}</strong></dd>
        <dt>{t('fertility.nak')}</dt><dd>{t('fertility.nakPada', { nak: s.nakshatra, pada: s.pada })}</dd>
        <dt>{t('fertility.lord')}</dt><dd>{s.lord} · {s.lordPlace}</dd>
        <dt>D9</dt><dd>{s.d9}</dd>
        <dt>D7</dt><dd>{s.d7}</dd>
      </dl>
      <Findings items={s.findings} />
    </Card>
  )
}

export function Fertility({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const f = lab.fertility
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('fertility.intro')}</p>
      <div className={css.grid2}>{f.sphuta.map((s) => <SphutaCard key={s.kind} s={s} />)}</div>
      <Card title={t('fertility.roles')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('fertility.head.planet')}</th><th>{t('fertility.head.role')}</th><th>{t('fertility.head.read')}</th><th>{t('fertility.head.place')}</th></tr></thead>
            <tbody>
              {f.roles.map((r) => (
                <tr key={r.id} className={TONE[r.tone]}>
                  <td><span className={css.dot} aria-hidden /><strong>{r.name}</strong></td><td>{r.role}</td><td>{r.read}</td><td>{r.place}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {f.male.length > 0 && (<><h2 className={css.groupTitle}>{t('fertility.male')}</h2><Checks items={f.male} /></>)}
      {f.female.length > 0 && (<><h2 className={css.groupTitle}>{t('fertility.female')}</h2><Checks items={f.female} /></>)}
      <h2 className={css.groupTitle}>{t('fertility.karmic')}</h2>
      <Checks items={f.karmic} />
      <Card title={t('fertility.d9')}>{f.d9.length ? <Findings items={f.d9} /> : <p className={css.muted}>{t('fertility.d9None')}</p>}</Card>
      <div className={cn(css.card, css.toned, css.sWarn)}><p className={css.text}>{t('fertility.caveat')}</p></div>
    </div>
  )
}

// ── Yogas ──

function YogaList({ items, all }: { items: YogaRow[]; all: boolean }) {
  const t = useTranslations('childLab')
  const shown = all ? items : items.filter((y) => y.met || y.near)
  if (!shown.length) return <p className={css.muted}>{t('yogas.noneMet')}</p>
  return (
    <div className={css.grid2}>
      {shown.map((y) => (
        <Card key={y.id} title={y.name} tone={y.met ? css.sPass : y.near ? css.sWarn : css.sInfo} pill={t(y.met ? 'yogas.met' : y.near ? 'yogas.near' : 'yogas.notMet')}>
          <ul className={css.conds}>
            {y.conds.map((c) => <li key={c.label}><span className={c.ok ? css.ok : css.no} aria-label={t(c.ok ? 'yogas.ok' : 'yogas.no')}>{c.ok ? '✓' : '·'}</span>{c.label}</li>)}
          </ul>
        </Card>
      ))}
    </div>
  )
}

export function Yogas({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const [all, setAll] = useState(false)
  const y = lab.yogas
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('yogas.intro')} {y.text}</p>
      <div className={css.chips}>
        <button type="button" className={cn(css.chip, all && css.chipOn)} aria-pressed={all} onClick={() => setAll((x) => !x)}>{t(all ? 'yogas.hideAll' : 'yogas.showAll')}</button>
      </div>
      <h2 className={css.groupTitle}>{t('yogas.blessing')}</h2>
      <YogaList items={y.blessing} all={all} />
      <h2 className={css.groupTitle}>{t('yogas.curse')}</h2>
      <YogaList items={y.curse} all={all} />
      <h2 className={css.groupTitle}>{t('yogas.spirit')}</h2>
      <YogaList items={y.spirit} all={all} />
      <h2 className={css.groupTitle}>{t('yogas.remedies')}</h2>
      <p className={css.intro}>{t('yogas.remediesIntro')}</p>
      <div className={css.grid2}>
        {lab.remedies.map((r) => (
          <Card key={r.id} title={r.name}>
            <p className={css.small}>{t('yogas.why', { why: r.why })}</p>
            <p className={css.text}>{r.text}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}

// ── Adoption ──

export function Adoption({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const a = lab.adoption
  return (
    <div className={css.stack}>
      <Card title={t('adoption.core', { n: a.coreMet })} tone={TONE[a.tone]} pill={`${a.coreMet} / 4`}>
        <p className={css.text}>{a.text}</p>
        <ul className={css.conds}>
          {a.core.map((c) => <li key={c.label}><span className={c.ok ? css.ok : css.no} aria-label={t(c.ok ? 'yogas.ok' : 'yogas.no')}>{c.ok ? '✓' : '·'}</span>{c.label}</li>)}
        </ul>
      </Card>
      {a.reason && <Card title={t('adoption.reason')}><p className={css.text}>{a.reason}</p></Card>}
      <h2 className={css.groupTitle}>{t('adoption.checks')}</h2>
      <Checks items={a.checks} />
      <div className={css.grid2}>
        <Card title={t('adoption.windows')}>
          <p className={css.small}>{t('adoption.windowsHint')}</p>
          {a.windows.length
            ? <ul className={css.list}>{a.windows.map((w) => <li key={`${w.label}-${w.from}`}><strong>{w.label}:</strong> {w.to ? t('adoption.ages', { from: w.from, to: w.to }) : t('adoption.agesFrom', { from: w.from })} <span className={css.muted}>— {w.flavour}</span></li>)}</ul>
            : <p className={css.muted}>{t('adoption.noWindows')}</p>}
        </Card>
        <Card title={t('adoption.gender')} pill={a.gender.text}>
          <List items={a.gender.votes} />
        </Card>
      </div>
    </div>
  )
}

// ── Timing ──

export function Timing({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
  const tm = lab.timing
  const [past, setPast] = useState(false)
  const rows = tm.windows.filter((w) => past || !w.past)
  const max = Math.max(10, ...tm.windows.map((w) => w.score))
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('timing.intro')}</p>
      <div className={css.grid2}>
        <Card title={t('timing.now', { date: lab.asOf })}>
          <ul className={css.list}>
            {tm.moment.periods.map((p) => <li key={p.level}><strong>{p.level}:</strong> {p.lord}{p.role ? <span className={css.muted}> — {p.role}</span> : null} <span className={css.muted}>({p.start} → {p.end})</span></li>)}
          </ul>
          <p className={css.text}>{tm.text}</p>
        </Card>
        <Card title={t('timing.sigs')}>
          <List items={tm.significators.map((s) => `${s.name}: ${s.role}`)} />
        </Card>
      </div>
      <Card title={t('timing.transits')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('timing.th.planet')}</th><th>{t('timing.th.sign')}</th><th>{t('timing.th.lagna')}</th><th>{t('timing.th.moon')}</th><th>{t('timing.th.note')}</th></tr></thead>
            <tbody>{tm.moment.transits.map((r) => <tr key={r.id}><td><strong>{r.name}</strong></td><td>{r.signName}</td><td>{r.fromLagna}</td><td>{r.fromMoon}</td><td>{r.note || '—'}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      <Card title={t('timing.windows')}>
        <p className={css.small}>{t('timing.windowsHint')}</p>
        <div className={css.chips}>
          <button type="button" className={cn(css.chip, past && css.chipOn)} aria-pressed={past} onClick={() => setPast((x) => !x)}>{t(past ? 'timing.hidePast' : 'timing.showPast')}</button>
        </div>
        {rows.length ? (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.th.period')}</th><th>{t('timing.th.dates')}</th><th>{t('timing.th.age')}</th><th>{t('timing.th.score')}</th><th>{t('timing.th.why')}</th></tr></thead>
              <tbody>
                {rows.map((w) => (
                  <tr key={`${w.start}-${w.md}-${w.ad}`} className={cn(w.current && css.rowOn)}>
                    <td className={css.nowrap}><strong>{w.md}–{w.ad}</strong>{w.strong && <span className={css.flag}>{t('timing.strong')}</span>}{w.current && <span className={css.flag}>{t('timing.current')}</span>}</td>
                    <td className={css.nowrap}>{w.start} → {w.end}</td>
                    <td className={css.nowrap}>{w.ageFrom}–{w.ageTo}</td>
                    <td><Meter value={w.score} max={max} tone={w.moon ? css.sPass : css.sWarn} /></td>
                    <td>{w.reasons.join('; ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={css.muted}>{t('timing.noWindows')}</p>}
      </Card>
    </div>
  )
}

// ── Spouse ──

export function Spouse({ lab, onPick }: { lab: ChildLabResponse; onPick?: () => void }) {
  const t = useTranslations('childLab')
  const p = lab.partner
  if (!p) {
    return (
      <div className={css.stack}>
        <h2 className={css.groupTitle}>{t('spouse.emptyTitle')}</h2>
        <p className={css.intro}>{t('spouse.emptyBody')}</p>
        {onPick && <div><button type="button" className="btn btn-primary" onClick={onPick}>{t('page.pickSpouse')}</button></div>}
      </div>
    )
  }
  return (
    <div className={css.stack}>
      <div className={css.grid2}>
        <Card title={p.name} tone={VERDICT[p.verdict]} pill={p.verdictName}>
          <dl className={css.dl}>
            <dt>{t('spouse.fifth')}</dt><dd>{p.fifth}</dd>
            <dt>{t('spouse.jupiter')}</dt><dd>{p.jupiter}</dd>
            <dt>{t('spouse.type')}</dt><dd>{p.typeName}</dd>
          </dl>
        </Card>
        <Card title={t('spouse.couple')}><Findings items={p.couple} /></Card>
      </div>
      <div className={css.grid2}>{p.sphuta.map((s) => <SphutaCard key={s.kind} s={s} />)}</div>
      <h2 className={css.groupTitle}>{t('spouse.checks')}</h2>
      <Checks items={p.checks} />
    </div>
  )
}

// ── Notes ──

export function Notes({ lab }: { lab: ChildLabResponse }) {
  const t = useTranslations('childLab')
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
