'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/spiritualLab/SpiritualLabPage.tsx
//  /spiritual-lab — Spiritual (Adhyatma Jyotish) lab for power users
//  and admins: charts and dasha, the four-trikona yantra, the planetary
//  ladder, Moon / Ketu / Rahu, the class rules, timing and the notes
//  library. The reading is built on the server; the role is checked here
//  for the UI and again on the server (MongoDB) before anything is sent.
// ─────────────────────────────────────────────────────────────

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
import type { Check, Finding, LibrarySection, NodeVerdict, NoteBlock, SpiritualLabResponse, Tone, TrikonaId } from '@/lib/engine/spiritualLab'
import { useSpiritualLab } from '@/features/spiritualLab/queries'
import css from './SpiritualLabPage.module.css'

type Tab = 'overview' | 'charts' | 'yantra' | 'ladder' | 'moon' | 'nodes' | 'yogas' | 'timing' | 'notes'
const TABS: Tab[] = ['overview', 'charts', 'yantra', 'ladder', 'moon', 'nodes', 'yogas', 'timing', 'notes']

const TONE: Record<Tone, string> = { pass: css.sPass!, warn: css.sWarn!, fail: css.sFail!, info: css.sInfo! }
const TRI: Record<TrikonaId, string> = { dharma: css.tDharma!, artha: css.tArtha!, kama: css.tKama!, moksha: css.tMoksha! }
const VERDICT: Record<NodeVerdict, string> = { strong: css.sPass!, mixed: css.sWarn!, weak: css.sFail!, neutral: css.sInfo! }
const SKY = { clear: css.sPass!, mixed: css.sWarn!, clouded: css.sFail! } as const

export default function SpiritualLabPage() {
  const t = useTranslations('spiritualLab')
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
  const t = useTranslations('spiritualLab')
  const { chart } = useChart()
  const { lang } = useLang()
  const [asOf, setAsOf] = useState('')
  const [tab, setTab] = useState<Tab>('overview')
  const query = useSpiritualLab(chart, lang, asOf || null, true)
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
              <span className={css.hint}>{t('page.asOfHint', { date: data.asOf })}</span>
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
          {tab === 'charts' && <Charts lab={data} />}
          {tab === 'yantra' && <YantraTab lab={data} />}
          {tab === 'ladder' && <Ladder lab={data} />}
          {tab === 'moon' && <Moon lab={data} />}
          {tab === 'nodes' && <Nodes lab={data} />}
          {tab === 'yogas' && <Yogas lab={data} />}
          {tab === 'timing' && <Timing lab={data} />}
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
  const t = useTranslations('spiritualLab')
  if (!items.length) return <p className={css.muted}>{t('yogas.none')}</p>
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

// ── Overview ──

export function Overview({ lab, onOpen }: { lab: SpiritualLabResponse; onOpen?: (tab: Tab) => void }) {
  const t = useTranslations('spiritualLab')
  const o = lab.overview
  const m = lab.moment
  const count = (tone: Tone) => lab.checks.filter((c) => c.tone === tone).length
  const steps: { id: Tab; title: string; hint: string }[] = [
    { id: 'yantra', title: t('overview.step.yantra'), hint: o.strongest },
    { id: 'ladder', title: t('overview.step.ladder'), hint: t('overview.step.ladderHint') },
    { id: 'moon', title: t('overview.step.moon'), hint: `${lab.moon.signName} · ${t(`sky.${lab.moon.sky}`)}` },
    { id: 'nodes', title: t('overview.step.nodes'), hint: t('overview.step.nodesHint', { ketu: t(`verdict.${lab.ketu.verdict}`), rahu: t(`verdict.${lab.rahu.verdict}`) }) },
    { id: 'yogas', title: t('overview.step.yogas'), hint: t('overview.step.yogasHint', { pass: count('pass'), warn: count('warn'), info: count('info') }) },
    { id: 'timing', title: t('overview.step.timing'), hint: m.periods.map((p) => p.lord).join(' › ') + (m.sadeSati.active ? ` · ${t('timing.sadeSati')}` : '') },
    { id: 'notes', title: t('overview.step.notes'), hint: t('overview.step.notesHint', { n: lab.library.length }) },
  ]
  return (
    <div className={css.stack}>
      <section aria-labelledby="sl-path">
        <h2 id="sl-path" className={css.groupTitle}>{t('overview.path')}</h2>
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
            <dt>{t('overview.moon')}</dt><dd>{o.moon}</dd>
            <dt>{t('overview.ketu')}</dt><dd>{o.ketu}</dd>
            <dt>{t('overview.rahu')}</dt><dd>{o.rahu}</dd>
            <dt>{t('overview.trikona')}</dt><dd>{o.strongest}</dd>
            <dt>{t('overview.ishta')}</dt><dd>{o.ishta}</dd>
          </dl>
        </Card>
        <Card title={t('overview.question')} tone={SKY[lab.moon.sky]} pill={t(`sky.${lab.moon.sky}`)}>
          <p className={css.quote}>{lab.moon.question}</p>
          <p className={css.small}>{t('overview.questionHint', { sign: lab.moon.signName })}</p>
        </Card>
        <Card title={t('overview.now', { date: lab.asOf })} tone={m.sadeSati.active ? css.sWarn : undefined} pill={m.sadeSati.active ? t('timing.sadeSati') : undefined}>
          <ul className={css.list}>
            {m.periods.map((p) => <li key={p.level}><strong>{p.level}:</strong> {p.lord} <span className={css.muted}>({p.start} → {p.end})</span></li>)}
          </ul>
          <p className={css.text}>{m.text}</p>
        </Card>
      </div>
      <Card title={t('overview.reading')}>
        <List items={o.headline} />
      </Card>
    </div>
  )
}

// ── Charts ──

export function Charts({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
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

// ── Yantra ──

/** House h sits on a circle, house 1 at the top, running anticlockwise like the north Indian chart. */
const point = (h: number, r: number, c = 200) => {
  const a = ((-90 - (h - 1) * 30) * Math.PI) / 180
  return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) }
}

function YantraSvg({ lab, focus }: { lab: SpiritualLabResponse; focus: TrikonaId | null }) {
  const t = useTranslations('spiritualLab')
  const y = lab.yantra
  const houses = y.trikonas.flatMap((tr) => tr.houses.map((h) => ({ ...h, tri: tr.id })))
  return (
    <svg viewBox="0 0 400 400" className={css.yantra} role="img" aria-label={t('yantra.svgLabel')}>
      <circle cx={200} cy={200} r={150} className={css.yRing} />
      {y.trikonas.map((tr) => {
        const pts = tr.houses.map((h) => point(h.house, 150)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
        return <polygon key={tr.id} points={pts} className={cn(css.yTri, TRI[tr.id], focus && focus !== tr.id && css.yTriDim, (focus === tr.id || (!focus && y.strongest === tr.id)) && css.yTriOn)} />
      })}
      <circle cx={200} cy={200} r={4} className={css.yBindu} />
      {houses.map((h) => {
        const n = point(h.house, 150)
        const lbl = point(h.house, 182)
        const dim = focus && focus !== h.tri
        return (
          <g key={h.house} className={TRI[h.tri]} opacity={dim ? 0.35 : 1}>
            <circle cx={n.x} cy={n.y} r={15} className={css.yNode} />
            <text x={n.x} y={n.y + 4} textAnchor="middle" className={css.yHouse}>{h.house}</text>
            <text x={lbl.x} y={lbl.y - 2} textAnchor="middle" className={css.ySign}>{h.signName}</text>
            {h.planets.length > 0 && <text x={lbl.x} y={lbl.y + 10} textAnchor="middle" className={css.yPlanet}>{h.planets.map((p) => p.name).join(' ')}</text>}
          </g>
        )
      })}
    </svg>
  )
}

export function YantraTab({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
  const [focus, setFocus] = useState<TrikonaId | null>(null)
  const y = lab.yantra
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('yantra.intro')}</p>
      <div className={css.yantraWrap}>
        <div className={css.card}>
          <YantraSvg lab={lab} focus={focus} />
          <div className={css.legend}>
            {y.trikonas.map((tr) => (
              <button key={tr.id} type="button" aria-pressed={focus === tr.id} className={cn(css.legendBtn, TRI[tr.id])} onClick={() => setFocus(focus === tr.id ? null : tr.id)}>
                <span className={css.swatch} aria-hidden />{tr.name}
              </button>
            ))}
          </div>
          <p className={css.small}>{y.doorNote}</p>
        </div>
        <div className={css.stack}>
          <Card title={t('yantra.strongest')} tone={TRI[y.strongest]}><p className={css.text}>{y.text}</p></Card>
          {y.trikonas.map((tr) => (
            <Card key={tr.id} title={tr.name} tone={TRI[tr.id]} pill={t('yantra.score', { n: tr.score })}>
              <p className={css.small}>{tr.goal}</p>
              <p className={css.text}>{tr.text}</p>
              <div className={css.tableWrap}>
                <table className={css.table}>
                  <thead><tr><th>{t('yantra.house')}</th><th>{t('yantra.sign')}</th><th>{t('yantra.lord')}</th><th>{t('yantra.door')}</th><th>{t('yantra.planets')}</th></tr></thead>
                  <tbody>
                    {tr.houses.map((h) => (
                      <tr key={h.house}><td><strong>{h.house}</strong></td><td>{h.signName}</td><td>{h.lord}</td><td>{h.door}</td><td>{h.planets.map((p) => p.name).join(', ') || '—'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Ladder ──

export function Ladder({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('ladder.intro')}</p>
      <div className={css.ladder}>
        {lab.ladder.map((s, i) => (
          <div key={s.id} className={css.rung}>
            <div className={css.stepNo}>{i + 1}</div>
            <Card title={<>{s.name}<span className={css.muted}>— {s.role}</span></>}>
              <p className={css.small}>{s.place}</p>
              <p className={css.text}>{s.text}</p>
              <p className={css.text}><strong>{t('ladder.inChart')}</strong> {s.read}</p>
            </Card>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Moon ──

export function Moon({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
  const m = lab.moon
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('moon.intro')}</p>
      <div className={css.grid2}>
        <Card title={t('moon.question', { sign: m.signName, nak: m.nakshatra })}>
          <p className={css.quote}>{m.question}</p>
          {m.stall && <><h4 className={css.subTitle}>{t('moon.stall')}</h4><p className={css.text}>{m.stall}</p></>}
        </Card>
        <Card title={t('moon.element', { element: m.elementName })}><p className={css.text}>{m.elementText}</p></Card>
        <Card title={t('moon.sky')} tone={SKY[m.sky]} pill={t(`sky.${m.sky}`)}>
          <p className={css.text}><span className={css.sky} aria-hidden />{m.skyText}</p>
          <List items={m.skyReasons} />
          <p className={css.small}>{m.caveat}</p>
        </Card>
        <Card title={t('moon.karma')}><p className={css.text}>{m.karma}</p></Card>
      </div>
      <h2 className={css.groupTitle}>{t('moon.combos')}</h2>
      {m.combos.length === 0 && <p className={css.muted}>{t('moon.noCombos')}</p>}
      <div className={css.grid2}>
        {m.combos.map((x) => (
          <Card key={x.id} title={x.name}>
            <div className={css.versus}>
              <div><h4 className={css.subTitle}>{t('moon.ordinary')}</h4><p className={css.text}>{x.ordinary}</p></div>
              <div><h4 className={css.subTitle}>{t('moon.spiritual')}</h4><p className={css.text}>{x.spiritual}</p></div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

// ── Ketu and Rahu ──

export function Nodes({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
  const k = lab.ketu, r = lab.rahu
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('nodes.intro')}</p>
      <div className={css.versus}>
        <Card title={t('nodes.ketu', { sign: k.signName, house: k.house })} tone={VERDICT[k.verdict]} pill={t(`verdict.${k.verdict}`)}>
          <p className={css.text}><strong>{k.signText}</strong></p>
          <p className={css.text}>{k.houseText}</p>
          <Findings items={k.reasons} />
          <p className={css.small}>{k.verdictText}</p>
        </Card>
        <Card title={t('nodes.rahu', { sign: r.signName, house: r.house })} tone={VERDICT[r.verdict]} pill={t(`verdict.${r.verdict}`)}>
          <p className={css.text}>{r.houseText}</p>
          {r.eighth && <p className={css.text}><strong>{t('nodes.eighth')}</strong> {r.eighth}</p>}
          <Findings items={r.reasons} />
          <p className={css.small}>{r.verdictText}</p>
          <h4 className={css.subTitle}>{t('nodes.questions')}</h4>
          <List items={r.questions} />
        </Card>
      </div>
    </div>
  )
}

// ── Yogas, blessings and ishta ──

export function Yogas({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
  const n = lab.ninth, i = lab.ishta
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('yogas.intro')}</p>
      {lab.checks.length === 0 && <Checks items={[]} />}
      {(['pass', 'warn', 'fail', 'info'] as const).map((tone) => {
        const items = lab.checks.filter((c) => c.tone === tone)
        if (!items.length) return null
        return (
          <section key={tone} className={css.stack} aria-label={t(`yogas.group.${tone}`)}>
            <h2 className={css.groupTitle}>{t(`yogas.group.${tone}`)} <span className={css.muted}>({items.length})</span></h2>
            <Checks items={items} />
          </section>
        )
      })}
      <h2 className={css.groupTitle}>{t('yogas.blessings')}</h2>
      <div className={css.grid2}>
        <Card title={t('yogas.ninth', { sign: n.signName })}>
          <dl className={css.dl}>
            <dt>{t('yogas.lord')}</dt><dd>{n.lord} · {n.lordPlace}</dd>
            <dt>{t('yogas.occupants')}</dt><dd>{n.occupants.join(', ') || '—'}</dd>
          </dl>
          <p className={css.text}>{n.text}</p>
          <Findings items={n.findings} />
        </Card>
        <Card title={t('yogas.ishta')}>
          <p className={css.text}>{i.text}</p>
          <ul className={css.list}>
            {i.picks.map((p) => <li key={p.from}><strong>{p.avatar}</strong>{p.full ? ` · ${t('yogas.fullAvatar')}` : ''} <span className={css.muted}>({p.why})</span></li>)}
          </ul>
          {i.marsDeities && <p className={css.text}>{i.marsDeities}</p>}
          <p className={css.small}>{i.caveat}</p>
        </Card>
        <Card title={t('yogas.lagnaEnd', { element: lab.lagnaEnd.elementName })}><p className={css.text}>{lab.lagnaEnd.text}</p></Card>
      </div>
    </div>
  )
}

// ── Timing ──

export function Timing({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
  const m = lab.moment
  const sc = lab.secondCycle
  return (
    <div className={css.stack}>
      <div className={css.grid2}>
        <Card title={t('timing.now', { date: lab.asOf })}>
          <ul className={css.list}>
            {m.periods.map((p) => <li key={p.level}><strong>{p.level}: {p.lord}</strong> <span className={css.muted}>({p.start} → {p.end})</span><br />{p.theme}</li>)}
          </ul>
        </Card>
        <Card title={t('timing.sadeSati')} tone={m.sadeSati.active ? css.sWarn : css.sInfo} pill={m.sadeSati.active ? t(`timing.phase.${m.sadeSati.phase}`) : undefined}>
          <p className={css.text}>{m.sadeSati.text}</p>
          {m.sadeSati.windows.length > 0 && <List items={m.sadeSati.windows.map((w) => `${w.start} → ${w.end}${w.current ? ` · ${t('timing.running')}` : ''}`)} />}
          <p className={css.small}>{t('timing.sadeSatiHint')}</p>
        </Card>
        <Card title={t('timing.transits')}>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.planet')}</th><th>{t('timing.sign')}</th><th>{t('timing.fromLagna')}</th><th>{t('timing.fromMoon')}</th><th>{t('timing.note')}</th></tr></thead>
              <tbody>{m.transits.map((x) => <tr key={x.id}><td><strong>{x.name}</strong></td><td>{x.signName}</td><td>{x.fromLagna}</td><td>{x.fromMoon}</td><td>{x.note || '—'}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
        <Card title={t('timing.secondCycle')}>
          <dl className={css.dl}>
            <dt>{t('timing.saturnReturn')}</dt><dd>{sc.saturn ? t('timing.atAge', { date: sc.saturn, age: sc.saturnAge ?? 0 }) : '—'}</dd>
            <dt>{t('timing.jupiterReturn')}</dt><dd>{sc.jupiter ? t('timing.atAge', { date: sc.jupiter, age: sc.jupiterAge ?? 0 }) : '—'}</dd>
          </dl>
          <p className={css.text}>{sc.text}</p>
        </Card>
      </div>

      <h2 className={css.groupTitle}>{t('timing.timeline')}</h2>
      <p className={css.intro}>{t('timing.timelineIntro')}</p>
      <div className={css.card}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('timing.mahadasha')}</th><th>{t('timing.dates')}</th><th>{t('timing.age')}</th><th>{t('timing.theme')}</th></tr></thead>
            <tbody>
              {lab.timeline.map((r) => (
                <tr key={r.start} className={cn(r.current && css.rowOn)}>
                  <td><strong>{r.lord}</strong>{r.current && <span className={css.flag}>{t('timing.running')}</span>}</td>
                  <td className={css.nowrap}>{r.start} → {r.end}</td>
                  <td className={css.nowrap}>{r.ageFrom}–{r.ageTo}</td>
                  <td>{r.theme}{r.flag && <><br /><span className={css.muted}>{r.flag}</span></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {lab.highlights.length > 0 && (
        <Card title={t('timing.highlights')}>
          <ul className={css.list}>{lab.highlights.map((h) => <li key={h.start}><strong>{h.md} / {h.ad}</strong> <span className={css.muted}>({h.start} → {h.end})</span> — {h.text}</li>)}</ul>
        </Card>
      )}

      <h2 className={css.groupTitle}>{t('timing.revisit')}</h2>
      <p className={css.intro}>{t('timing.revisitIntro')}</p>
      <div className={css.grid3}>
        {lab.revisit.map((r) => (
          <Card key={r.id} title={r.title}>
            <p className={css.text}>{r.question}</p>
            {r.periods.length
              ? <ul className={css.list}>{r.periods.map((p) => <li key={`${p.level}-${p.start}`}>{p.level} <span className={css.muted}>({p.start} → {p.end})</span></li>)}</ul>
              : <p className={css.muted}>{t('timing.noPeriods')}</p>}
          </Card>
        ))}
      </div>
    </div>
  )
}

// ── Notes ──

export function Notes({ lab }: { lab: SpiritualLabResponse }) {
  const t = useTranslations('spiritualLab')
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
