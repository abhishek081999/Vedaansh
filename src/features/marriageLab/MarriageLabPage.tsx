'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/marriageLab/MarriageLabPage.tsx
//  /marriage-lab — Marriage lab for power users and admins: the promise,
//  the prominent marriage planet, the soul's exam and karma debt, the
//  marriage energies, the Moon and Saturn, the class rules, a timing
//  ribbon, a partner chart and the notes library. The reading is built
//  on the server; the role is checked here for the UI and again on the
//  server (MongoDB) before anything is sent.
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
import type { Check, Finding, LibrarySection, MarriageLabResponse, NoteBlock, Tone, TypeId } from '@/lib/engine/marriageLab'
import { useMarriageLab, type PartnerBirth } from '@/features/marriageLab/queries'
import css from './MarriageLabPage.module.css'

const SavedChartSelector = dynamic(() => import('@/features/charts/SavedChartSelector').then((m) => m.SavedChartSelector), { ssr: false })

type Tab = 'overview' | 'charts' | 'promise' | 'soul' | 'energies' | 'mars' | 'bond' | 'moon' | 'rules' | 'timing' | 'partner' | 'notes'
const TABS: Tab[] = ['overview', 'charts', 'promise', 'soul', 'energies', 'mars', 'bond', 'moon', 'rules', 'timing', 'partner', 'notes']

const TONE: Record<Tone, string> = { pass: css.sPass!, warn: css.sWarn!, fail: css.sFail!, info: css.sInfo! }
const LEVEL_TONE = { strong: css.sPass!, balanced: css.sWarn!, weak: css.sFail! } as const
const VERDICT_TONE = { strong: css.sPass!, mixed: css.sWarn!, weak: css.sFail! } as const
const SECURITY_TONE = { secure: css.sPass!, mixed: css.sWarn!, insecure: css.sFail! } as const
const UNMARRIED_TONE = { low: css.sPass!, possible: css.sWarn!, high: css.sFail! } as const
const TYPE_TONE: Record<TypeId, string> = { venus: css.eVenus!, jupiter: css.eJupiter!, moon: css.eMoon!, saturn: css.eSaturn!, rahu: css.eRahu! }

export default function MarriageLabPage() {
  const t = useTranslations('marriageLab')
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
  const t = useTranslations('marriageLab')
  const { chart } = useChart()
  const { lang } = useLang()
  const [asOf, setAsOf] = useState('')
  const [marriedOn, setMarriedOn] = useState('')
  const [partner, setPartner] = useState<PartnerBirth | null>(null)
  const [picking, setPicking] = useState(false)
  const [tab, setTab] = useState<Tab>('overview')
  const query = useMarriageLab(chart, lang, asOf || null, marriedOn || null, partner, true)
  const data = query.data
  const pickPartner = () => setPicking(true)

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
            setPartner({ name: c.name, birthDate: c.birthDate, birthTime: c.birthTime, birthPlace: c.birthPlace, latitude: c.latitude, longitude: c.longitude, timezone: c.timezone, gender: chart?.meta.gender === 'female' ? 'male' : 'female' })
            setTab('partner')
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
              <label className={css.field}>
                <span>{t('page.marriedOn')}</span>
                <input type="date" className="input" value={marriedOn} onChange={(e) => setMarriedOn(e.target.value)} />
              </label>
              {marriedOn && <button type="button" className={css.chip} onClick={() => setMarriedOn('')}>{t('page.clear')}</button>}
              <div className={css.field}>
                <span>{t('page.partner')}</span>
                <div className={css.chips}>
                  <button type="button" className={cn(css.chip, partner && css.chipOn)} onClick={pickPartner}>{partner ? partner.name : t('page.pickPartner')}</button>
                  {partner && <button type="button" className={css.chip} onClick={() => setPartner(null)} aria-label={t('page.clearPartner')}>×</button>}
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
          {tab === 'energies' && <Energies lab={data} />}
          {tab === 'mars' && <MarsTab lab={data} />}
          {tab === 'bond' && <BondTab lab={data} />}
          {tab === 'moon' && <MoonTab lab={data} />}
          {tab === 'rules' && <Rules lab={data} />}
          {tab === 'timing' && <Timing lab={data} />}
          {tab === 'partner' && <Partner lab={data} onPick={pickPartner} />}
          {tab === 'notes' && <Notes lab={data} />}
        </div>
      )}
    </div>
  )
}

// ── Helpers ──

function Card({ title, tone, pill, children, className }: { title: ReactNode; tone?: string; pill?: string; children: ReactNode; className?: string }) {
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

function Findings({ items }: { items: Finding[] }) {
  if (!items.length) return null
  return (
    <ul className={css.findings}>
      {items.map((f, i) => <li key={`${i}-${f.text.slice(0, 24)}`} className={cn(css.finding, TONE[f.tone])}><span className={css.dot} aria-hidden />{f.text}</li>)}
    </ul>
  )
}

function Checks({ items }: { items: Check[] }) {
  const t = useTranslations('marriageLab')
  if (!items.length) return <p className={css.muted}>{t('rules.none')}</p>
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
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return <div className={cn(css.meter, tone)} role="presentation"><span style={{ width: `${pct}%` }} /></div>
}

// ── Visuals ──

/** Pentagon radar of the five marriage energies. */
export function EnergyRadar({ lab }: { lab: MarriageLabResponse }) {
  const S = 260, C = S / 2, R = 92
  const scores = lab.types.scores
  const max = Math.max(4, ...scores.map((s) => s.score))
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / scores.length
    return [C + r * Math.cos(a), C + r * Math.sin(a)] as const
  }
  const ring = (f: number) => scores.map((_, i) => pt(i, R * f).join(',')).join(' ')
  const poly = scores.map((s, i) => pt(i, R * (0.08 + 0.92 * (s.score / max))).join(',')).join(' ')
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className={css.radar} role="img" aria-label={lab.types.text}>
      {[0.33, 0.66, 1].map((f) => <polygon key={f} points={ring(f)} className={css.rRing} />)}
      {scores.map((_, i) => { const [x, y] = pt(i, R); return <line key={i} x1={C} y1={C} x2={x} y2={y} className={css.rAxis} /> })}
      <polygon points={poly} className={css.rShape} />
      {scores.map((s, i) => {
        const [x, y] = pt(i, R * (0.08 + 0.92 * (s.score / max)))
        const [lx, ly] = pt(i, R + 22)
        return (
          <g key={s.id} className={TYPE_TONE[s.id]}>
            <circle cx={x} cy={y} r={s.id === lab.types.primary ? 5 : 3.5} className={css.rDot} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className={cn(css.rLabel, s.id === lab.types.primary && css.rLabelOn)}>{s.name.split(/[\s-]/)[0]}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** Self (lagna) and other (7th) as two poles joined by the bond. */
export function Poles({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const s = lab.soul
  const r = (l: string) => (l === 'strong' ? 46 : l === 'balanced' ? 38 : 30)
  return (
    <svg viewBox="0 0 420 170" className={css.poles} role="img" aria-label={s.text}>
      <line x1="110" y1="85" x2="310" y2="85" className={cn(css.bondLine, lab.soul.bond.length >= 2 && css.bondStrong)} />
      <text x="210" y="74" textAnchor="middle" className={css.bondLabel}>{t('soul.bondCount', { n: s.bond.length })}</text>
      <g className={LEVEL_TONE[s.lagnaLord.level]}>
        <circle cx="90" cy="85" r={r(s.lagnaLord.level)} className={css.pole} />
        <text x="90" y="80" textAnchor="middle" className={css.poleTitle}>{t('soul.self')}</text>
        <text x="90" y="96" textAnchor="middle" className={css.poleSub}>{s.lagnaLord.name}</text>
      </g>
      <g className={LEVEL_TONE[s.seventhLord.level]}>
        <circle cx="330" cy="85" r={r(s.seventhLord.level)} className={css.pole} />
        <text x="330" y="80" textAnchor="middle" className={css.poleTitle}>{t('soul.other')}</text>
        <text x="330" y="96" textAnchor="middle" className={css.poleSub}>{s.seventhLord.name}</text>
      </g>
      <text x="90" y="160" textAnchor="middle" className={css.poleFoot}>{t(`level.${s.lagnaLord.level}`)}</text>
      <text x="330" y="160" textAnchor="middle" className={css.poleFoot}>{t(`level.${s.seventhLord.level}`)}</text>
    </svg>
  )
}

/** A 2×2 grid with one active cell. */
function Quad({ rows, cols, active, cells, labels }: { rows: [string, string]; cols: [string, string]; active: [number, number]; cells: string[][]; labels: { x: string; y: string } }) {
  return (
    <div className={css.quadWrap}>
      <div className={css.quadY}>{labels.y}</div>
      <div className={css.quad}>
        <span />
        {cols.map((c) => <span key={c} className={css.quadHead}>{c}</span>)}
        {rows.map((r, i) => (
          <QuadRow key={r} label={r}>
            {cols.map((_, j) => (
              <div key={j} className={cn(css.quadCell, active[0] === i && active[1] === j && css.quadOn)}>{cells[i]![j]}</div>
            ))}
          </QuadRow>
        ))}
      </div>
      <div className={css.quadX}>{labels.x}</div>
    </div>
  )
}
function QuadRow({ label, children }: { label: string; children: ReactNode }) {
  return <><span className={css.quadHead}>{label}</span>{children}</>
}

/** Sarvashtakavarga by house with the 25 and 28 lines. */
export function SavBars({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const hs = lab.sav.houses
  if (!hs.length) return <p className={css.muted}>{t('promise.noSav')}</p>
  const W = 480, H = 170, pad = 22, bw = (W - pad * 2) / 12, max = Math.max(40, ...hs.map((h) => h.bindus))
  const y = (v: number) => H - 22 - ((H - 40) * v) / max
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={css.bars} role="img" aria-label={lab.sav.text}>
      {[25, 28].map((v) => (
        <g key={v}>
          <line x1={pad} x2={W - pad} y1={y(v)} y2={y(v)} className={v === 25 ? css.lineFloor : css.lineAvg} />
          <text x={W - pad + 2} y={y(v) + 3} className={css.axisNote}>{v}</text>
        </g>
      ))}
      {hs.map((h, i) => {
        const x = pad + i * bw + 4
        const key = [6, 7, 8].includes(h.house)
        return (
          <g key={h.house} className={TONE[h.tone]}>
            <rect x={x} y={y(h.bindus)} width={bw - 8} height={H - 22 - y(h.bindus)} rx="3" className={cn(css.bar, key && css.barKey)} />
            <text x={x + (bw - 8) / 2} y={y(h.bindus) - 4} textAnchor="middle" className={css.barVal}>{h.bindus}</text>
            <text x={x + (bw - 8) / 2} y={H - 8} textAnchor="middle" className={cn(css.axisNote, key && css.axisKey)}>{h.house}</text>
          </g>
        )
      })}
    </svg>
  )
}

// ── Overview ──

export function Overview({ lab, onOpen }: { lab: MarriageLabResponse; onOpen?: (tab: Tab) => void }) {
  const t = useTranslations('marriageLab')
  const o = lab.overview
  const steps: { id: Tab; title: string; hint: string }[] = [
    { id: 'promise', title: t('overview.step.promise'), hint: `${t(`verdict.${lab.promise.verdict}`)} · ${o.prominent}` },
    { id: 'soul', title: t('overview.step.soul'), hint: t('overview.step.soulHint', { n: lab.rin.count }) },
    { id: 'energies', title: t('overview.step.energies'), hint: `${o.type} · ${lab.vj.name}` },
    { id: 'moon', title: t('overview.step.moon'), hint: `${lab.moon.signName} · ${t(`security.${lab.moon.security}`)}` },
    { id: 'rules', title: t('overview.step.rules'), hint: t('overview.step.rulesHint', { n: lab.checks.length, u: t(`unmarried.${lab.unmarried.level}`) }) },
    { id: 'timing', title: t('overview.step.timing'), hint: lab.timing.next ? t('overview.step.timingHint', { d: lab.timing.next.start, a: Math.floor(lab.timing.next.ageFrom) }) : t('timing.noWindow') },
    { id: 'partner', title: t('overview.step.partner'), hint: lab.partner ? lab.partner.name : t('overview.step.partnerHint') },
    { id: 'notes', title: t('overview.step.notes'), hint: t('overview.step.notesHint', { n: lab.library.length }) },
  ]
  return (
    <div className={css.stack}>
      <div className={css.hero}>
        <div className={css.heroCol}>
          <div className={cn(css.verdict, VERDICT_TONE[lab.promise.verdict])}>
            <span className={css.verdictLabel}>{t('overview.promise')}</span>
            <span className={css.verdictValue}>{t(`verdict.${lab.promise.verdict}`)}</span>
          </div>
          <dl className={css.dl}>
            <dt>{t('overview.lagna')}</dt><dd>{o.lagna}</dd>
            <dt>{t('overview.seventh')}</dt><dd>{o.seventh}</dd>
            <dt>{t('overview.venus')}</dt><dd>{o.venus}</dd>
            <dt>{t('overview.jupiter')}</dt><dd>{o.jupiter}</dd>
            <dt>{t('overview.moon')}</dt><dd>{o.moon}</dd>
            <dt>{t('overview.prominent')}</dt><dd>{o.prominent}</dd>
          </dl>
        </div>
        <div className={css.heroRadar}>
          <EnergyRadar lab={lab} />
          <p className={css.small}>{lab.types.text}</p>
        </div>
      </div>
      <Card title={t('overview.reading')}>
        <List items={o.headline} />
      </Card>
      <section aria-labelledby="ml-path">
        <h2 id="ml-path" className={css.groupTitle}>{t('overview.path')}</h2>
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
    </div>
  )
}

// ── Charts ──

export function Charts({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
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

// ── Promise ──

export function PromiseTab({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const p = lab.promise
  const s7 = lab.seventh
  const maxProm = Math.max(1, ...lab.prominence.map((x) => x.score))
  return (
    <div className={css.stack}>
      <Card title={t('promise.title')} tone={VERDICT_TONE[p.verdict]} pill={t(`verdict.${p.verdict}`)}>
        <p className={css.text}>{p.text}</p>
        <div className={css.versus}>
          <div><h4 className={css.subTitle}>D1</h4><Findings items={p.d1} /></div>
          <div><h4 className={css.subTitle}>D9</h4><Findings items={p.d9} /></div>
        </div>
        <p className={css.small}>{p.caveat}</p>
      </Card>

      <div className={css.grid2}>
        <Card title={t('promise.sav')}>
          <SavBars lab={lab} />
          <p className={css.small}>{lab.sav.text}</p>
          {lab.sav.lordBav && (
            <>
              <h4 className={css.subTitle}>{t('promise.lordBav', { p: lab.sav.lordBav.planet })}</h4>
              <div className={css.miniBars} aria-hidden>
                {lab.sav.lordBav.byHouse.map((b, i) => (
                  <span key={i} className={cn(css.miniBar, i === 6 && css.miniKey, lab.sav.lordBav!.topHouses.includes(i + 1) && css.miniTop)} style={{ height: `${(b / 8) * 100}%` }} title={`${i + 1}: ${b}`} />
                ))}
              </div>
              <p className={css.small}>{lab.sav.lordBav.text}</p>
            </>
          )}
        </Card>
        <Card title={t('promise.prominence')}>
          <p className={css.small}>{t('promise.prominenceHint')}</p>
          <div className={css.stackTight}>
            {lab.prominence.filter((x) => x.score > 0).map((x, i) => (
              <div key={x.id}>
                <div className={css.barRow}>
                  <span className={cn(i === 0 && css.strongText)}>{x.name}</span>
                  <Meter value={x.score} max={maxProm} tone={i === 0 ? css.sPass : undefined} />
                  <span className={css.num}>{x.score}</span>
                </div>
                {i < 3 && <p className={css.small}>{x.reasons.join(' · ')}</p>}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title={t('promise.seventh', { s: s7.signName })} pill={s7.lord}>
        <dl className={css.dl}>
          <dt>{t('promise.lordPlace')}</dt><dd>{s7.lordPlace}</dd>
          <dt>{t('promise.descendant')}</dt><dd>{s7.descendant} · {s7.descendantLord}</dd>
          <dt>{t('promise.occupants')}</dt><dd>{s7.occupants.join(', ') || '—'}</dd>
          <dt>{t('promise.aspecters')}</dt><dd>{s7.aspecters.join(', ') || '—'}</dd>
        </dl>
      </Card>

      <Card title={t('promise.chalit')} pill={t('promise.chalitCount', { n: lab.chalit.shifts.length })}>
        <p className={css.text}>{lab.chalit.text}</p>
        {lab.chalit.shifts.length > 0 && (
          <div className={css.chips}>
            {lab.chalit.shifts.map((x) => <span key={x.id} className={cn(css.pill, x.touchesSeventh ? css.sWarn : css.sInfo)}>{x.name}: {x.from} → {x.to}</span>)}
          </div>
        )}
      </Card>

      <BphsCard lab={lab} />

      <EightHouses lab={lab} />
    </div>
  )
}

// ── Soul ──

export function Soul({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const s = lab.soul
  const r = lab.rin
  return (
    <div className={css.stack}>
      <Card title={t('soul.exam')}>
        <Poles lab={lab} />
        <p className={css.text}>{s.relation} {s.text}</p>
        <dl className={css.dl}>
          <dt>{t('soul.lagnaLord')}</dt><dd>{s.lagnaLord.name} · {s.lagnaLord.place}</dd>
          <dt>{t('soul.seventhLord')}</dt><dd>{s.seventhLord.name} · {s.seventhLord.place}</dd>
        </dl>
      </Card>
      <KarmicCard lab={lab} />
      <div className={css.grid2}>
        <Card title={t('soul.bond')}>
          <p className={css.small}>{s.bondText}</p>
          {s.bond.length ? <Findings items={s.bond} /> : <p className={css.muted}>{t('soul.noBond')}</p>}
          {s.fourth && <><h4 className={css.subTitle}>{t('soul.fourth')}</h4><p className={css.text}>{s.fourth}</p></>}
        </Card>
        <Card title={t('soul.rin')} tone={r.count ? css.sWarn : css.sPass} pill={t('soul.rinCount', { n: r.count })}>
          <p className={css.text}>{r.text}</p>
          {r.items.length > 0 && (
            <ul className={css.findings}>
              {r.items.map((x) => <li key={x.id} className={cn(css.finding, css.sWarn)}><span className={css.dot} aria-hidden /><span><span className={css.pill}>{x.kindName}</span> {x.text}</span></li>)}
            </ul>
          )}
          <h4 className={css.subTitle}>{t('soul.endings')}</h4>
          <Findings items={r.endings} />
          <p className={css.small}>{r.caveat}</p>
        </Card>
      </div>
      {r.triggers.length > 0 && (
        <Card title={t('soul.triggers')}>
          <p className={css.small}>{t('soul.triggersHint')}</p>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.period')}</th><th>{t('timing.from')}</th><th>{t('timing.to')}</th><th>{t('timing.age')}</th></tr></thead>
              <tbody>{r.triggers.map((x) => <tr key={x.start}><td>{x.md} › {x.ad}</td><td>{x.start}</td><td>{x.end}</td><td>{x.age}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}

// ── Energies ──

export function Energies({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const vj = lab.vj
  const s7 = lab.seventh
  const vjActive: [number, number] = [vj.jupiter === 'weak' ? 1 : 0, vj.venus === 'weak' ? 1 : 0]
  const sqActive: [number, number] = [s7.struggle ? 0 : 1, s7.attachment ? 0 : 1]
  return (
    <div className={css.stack}>
      <div className={css.grid2}>
        <Card title={t('energies.radar')}>
          <EnergyRadar lab={lab} />
          <p className={css.small}>{lab.types.text}</p>
        </Card>
        <Card title={t('energies.vj')} pill={vj.name}>
          <Quad
            labels={{ x: t('energies.venus'), y: t('energies.jupiter') }}
            cols={[t('level.strong'), t('level.weak')]} rows={[t('level.strong'), t('level.weak')]}
            active={vjActive}
            cells={[[t('energies.vjBoth'), t('energies.vjDuty')], [t('energies.vjShow'), t('energies.vjImmature')]]}
          />
          <p className={css.text}>{vj.text}</p>
          <List items={vj.signs} />
        </Card>
      </div>
      <div className={css.grid2}>
        <Card title={t('energies.venus')} tone={LEVEL_TONE[vj.venus]} pill={t(`level.${vj.venus}`)}><List items={vj.venusReasons} /></Card>
        <Card title={t('energies.jupiter')} tone={LEVEL_TONE[vj.jupiter]} pill={t(`level.${vj.jupiter}`)}><List items={vj.jupiterReasons} /></Card>
      </div>
      {vj.rahuText && (
        <Card title={t('energies.rahu')} tone={css.sFail}>
          <p className={css.text}>{vj.rahuText}</p>
          <Findings items={vj.rescue} />
        </Card>
      )}
      {!vj.rahuText && vj.rescue.length > 0 && <Card title={t('energies.rescue')}><Findings items={vj.rescue} /></Card>}
      <div className={css.grid3}>
        {lab.types.scores.map((s) => (
          <Card key={s.id} title={s.name} className={TYPE_TONE[s.id]} pill={s.id === lab.types.primary ? t('energies.leads') : undefined}>
            <Meter value={s.score} max={Math.max(4, ...lab.types.scores.map((x) => x.score))} />
            <p className={css.text}>{s.text}</p>
            <p className={css.small}>{s.watch}</p>
          </Card>
        ))}
      </div>
      <Card title={t('energies.seventhQuad')} pill={s7.quadrantName}>
        <Quad
          labels={{ x: t('energies.attachment'), y: t('energies.struggle') }}
          cols={[t('energies.yes'), t('energies.no')]} rows={[t('energies.yes'), t('energies.no')]}
          active={sqActive}
          cells={[[t('energies.q.sa'), t('energies.q.sd')], [t('energies.q.ca'), t('energies.q.cd')]]}
        />
        <p className={css.text}>{s7.text}</p>
        <div className={css.versus}>
          <div><h4 className={css.subTitle}>{t('energies.struggle')}</h4><List items={s7.struggleReasons} />{!s7.struggleReasons.length && <p className={css.small}>—</p>}</div>
          <div><h4 className={css.subTitle}>{t('energies.attachment')}</h4><List items={[...s7.attachReasons, ...s7.detachReasons.map((x) => `− ${x}`)]} />{!s7.attachReasons.length && !s7.detachReasons.length && <p className={css.small}>—</p>}</div>
        </div>
      </Card>
    </div>
  )
}

// ── Mars ──

const HEAT_MAX = 8

/** Two flames: Mars's heat in D1 and in D9. */
export function MarsFlames({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const m = lab.mars
  const flame = (x: number, heat: number, label: string, sub: string, tone: string) => {
    const h = 44 + (heat / HEAT_MAX) * 76
    const top = 150 - h
    return (
      <g className={tone}>
        <path d={`M ${x} 150 C ${x - 34} 150 ${x - 38} ${top + h * 0.45} ${x - 10} ${top + h * 0.2} C ${x - 6} ${top + h * 0.35} ${x + 4} ${top + h * 0.3} ${x} ${top} C ${x + 22} ${top + h * 0.25} ${x + 40} ${top + h * 0.5} ${x + 30} 132 C ${x + 26} 146 ${x + 16} 150 ${x} 150 Z`} className={css.flame} />
        <text x={x} y={172} textAnchor="middle" className={css.poleTitle}>{label}</text>
        <text x={x} y={188} textAnchor="middle" className={css.poleSub}>{sub}</text>
      </g>
    )
  }
  const tone = (h: number) => (h >= 5 ? css.sFail! : h >= 3 ? css.sWarn! : css.sPass!)
  return (
    <svg viewBox="0 0 320 196" className={css.flames} role="img" aria-label={m.text}>
      <line x1="20" y1="150" x2="300" y2="150" className={css.rAxis} />
      {flame(100, m.d1.heat, 'D1', `${t(`level.${m.d1.level}`)} · ${m.d1.heat}/${HEAT_MAX}`, tone(m.d1.heat))}
      {flame(220, m.d9.heat, 'D9', `${t(`level.${m.d9.level}`)} · ${m.d9.heat}/${HEAT_MAX}`, tone(m.d9.heat))}
      {m.transform && <path d="M 140 90 Q 160 70 180 90" className={css.arrow} markerEnd="url(#mlArrow)" />}
      <defs><marker id="mlArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" className={css.arrowHead} /></marker></defs>
    </svg>
  )
}

export function MarsTab({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const m = lab.mars
  const mvActive: [number, number] = [m.venus.mars === 'weak' ? 1 : 0, m.venus.venus === 'weak' ? 1 : 0]
  return (
    <div className={css.stack}>
      <div className={css.grid2}>
        <Card title={t('mars.heat')} tone={LEVEL_TONE[m.d1.level]} pill={m.element.name}>
          <MarsFlames lab={lab} />
          <p className={css.text}>{m.text}</p>
          <p className={css.small}>{t('mars.heatHint')}</p>
        </Card>
        <Card title={t('mars.venus')} pill={m.venus.name}>
          <Quad
            labels={{ x: t('energies.venus'), y: t('mars.mars') }}
            cols={[t('level.strong'), t('level.weak')]} rows={[t('level.strong'), t('level.weak')]}
            active={mvActive}
            cells={[[t('mars.mvBoth'), t('mars.mvPassion')], [t('mars.mvLove'), t('mars.mvNeither')]]}
          />
          <p className={css.text}>{m.venus.text}</p>
        </Card>
      </div>
      <Card title={t('mars.reading')}>
        <Findings items={m.findings} />
        <h4 className={css.subTitle}>{t('mars.lens')}</h4>
        <p className={css.text}>{m.lens}</p>
      </Card>
      <div className={css.grid2}>
        <Card title={t('mars.combos')} pill={String(m.combos.length)}>
          {m.combos.length ? (
            <ul className={css.findings}>
              {m.combos.map((x) => <li key={x.id} className={cn(css.finding, css.sInfo)}><span className={css.dot} aria-hidden /><span><span className={css.pill}>{x.name} · {x.how}</span> {x.text}</span></li>)}
            </ul>
          ) : <p className={css.muted}>{t('mars.noCombos')}</p>}
          {m.sunVenus && <p className={css.text}>{m.sunVenus}</p>}
        </Card>
        <Card title={t('mars.saturn')} tone={m.saturn ? (m.saturn.steer === 'Ma' ? css.sWarn : css.sPass) : undefined} pill={m.saturn ? t(`mars.steer.${m.saturn.steer}`) : undefined}>
          {m.saturn ? <p className={css.text}>{m.saturn.text}</p> : <p className={css.muted}>{t('mars.noSaturn')}</p>}
          <p className={css.small}>{t('mars.saturnHint')}</p>
        </Card>
      </div>
    </div>
  )
}

// ── Hold, separate or end ──

const BOND_TONE = { holds: css.sPass!, strain: css.sWarn!, separation: css.sFail!, divorce: css.sFail! } as const

/** Moon, Venus and Saturn as a triangle: a node lights red when its energy is imbalanced; an edge breaks when either end does. */
export function EnergyTriad({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const b = lab.bond
  const pos: Record<string, [number, number]> = { Mo: [160, 46], Ve: [64, 196], Sa: [256, 196] }
  const by = Object.fromEntries(b.energies.map((e) => [e.id, e]))
  const edge = (a: string, z: string) => {
    const broken = by[a]!.imbalanced || by[z]!.imbalanced
    return <line key={a + z} x1={pos[a]![0]} y1={pos[a]![1]} x2={pos[z]![0]} y2={pos[z]![1]} className={cn(css.triEdge, broken && css.triBroken)} />
  }
  return (
    <svg viewBox="0 0 320 250" className={css.triad} role="img" aria-label={b.text}>
      {edge('Mo', 'Ve')}{edge('Ve', 'Sa')}{edge('Sa', 'Mo')}
      <text x={160} y={150} textAnchor="middle" className={css.triCount}>{b.imbalanced}/3</text>
      <text x={160} y={168} textAnchor="middle" className={css.poleSub}>{t(`bond.verdict.${b.verdict}`)}</text>
      {b.energies.map((e) => {
        const [x, y] = pos[e.id]!
        return (
          <g key={e.id} className={e.imbalanced ? css.sFail : e.level === 'strong' ? css.sPass : css.sWarn}>
            <circle cx={x} cy={y} r={28} className={css.triNode} />
            <text x={x} y={y + 4} textAnchor="middle" className={css.poleTitle}>{e.planet}</text>
            <text x={x} y={y + (e.id === 'Mo' ? -36 : 46)} textAnchor="middle" className={css.poleSub}>{e.name}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** Saturn's cycle through a marriage: the phase bands over thirty years, with a marker for today. */
export function SaturnArc({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const b = lab.bond
  const X0 = 16, X1 = 304, Y = 46
  const x = (yr: number) => X0 + (Math.min(30, Math.max(0, yr)) / 30) * (X1 - X0)
  const bands: { from: number; to: number; name?: string; text?: string; current?: boolean; past?: boolean }[] = b.phases ?? PHASE_FALLBACK
  return (
    <svg viewBox="0 0 320 92" className={css.arc} role="img" aria-label={t('bond.cycle')}>
      <line x1={X0} y1={Y} x2={X1} y2={Y} className={css.rAxis} />
      {[0, 5, 10, 15, 20, 25, 30].map((yr) => <text key={yr} x={x(yr)} y={Y + 26} textAnchor="middle" className={css.arcTick}>{yr}</text>)}
      {bands.map((p) => (
        <rect key={p.from} x={x(p.from)} y={Y - 12} width={Math.max(4, x(p.to) - x(p.from))} height={24} rx={4} className={cn(css.arcBand, p.current && css.arcNow, p.past && css.arcPast)}>
          {p.name && <title>{`${p.name}: ${p.text ?? ''}`}</title>}
        </rect>
      ))}
      {b.yearsMarried != null && b.yearsMarried >= 0 && (
        <g>
          <line x1={x(b.yearsMarried)} y1={Y - 22} x2={x(b.yearsMarried)} y2={Y + 16} className={css.arcMark} />
          <text x={x(b.yearsMarried)} y={Y - 26} textAnchor="middle" className={css.arcLabel}>{t('bond.now', { y: b.yearsMarried })}</text>
        </g>
      )}
    </svg>
  )
}

const PHASE_FALLBACK = [{ from: 3, to: 5 }, { from: 7, to: 8.5 }, { from: 14, to: 15.5 }, { from: 21, to: 22.5 }, { from: 28, to: 30 }]

export function BondTab({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const b = lab.bond
  return (
    <div className={css.stack}>
      <div className={css.grid2}>
        <Card title={t('bond.energies')} tone={BOND_TONE[b.verdict]} pill={t(`bond.verdict.${b.verdict}`)}>
          <EnergyTriad lab={lab} />
          <p className={css.text}>{b.text}</p>
        </Card>
        <Card title={t('bond.rows')}>
          <ul className={css.findings}>
            {b.energies.map((e) => (
              <li key={e.id} className={cn(css.finding, e.imbalanced ? css.sFail : e.level === 'strong' ? css.sPass : css.sWarn)}>
                <span className={css.dot} aria-hidden />
                <span>
                  <span className={css.pill}>{e.planet} · {e.name} · {t(`level.${e.level}`)} / D9 {t(`level.${e.d9}`)}</span>{' '}
                  {e.imbalanced ? e.breaks : e.holds}
                  {e.reasons.length > 0 && <span className={css.small}> — {e.reasons.slice(0, 4).join(', ')}</span>}
                </span>
              </li>
            ))}
          </ul>
          <h4 className={css.subTitle}>{t('bond.threads')}</h4>
          {b.threads.length ? <List items={b.threads} /> : <p className={css.muted}>{t('bond.noThread')}</p>}
          {b.spiritual && <p className={css.text}>{t('bond.spiritual')}</p>}
        </Card>
      </div>
      <div className={css.grid3}>
        {b.stages.map((s) => (
          <Card key={s.stage} title={t('bond.stage', { n: s.stage, c: s.chart })} tone={TONE[s.tone]} pill={t(`tone.${s.tone}`)}>
            <p className={css.small}>{t(`bond.stageHint.${s.stage}`)}</p>
            <Findings items={s.findings} />
          </Card>
        ))}
      </div>
      <div className={css.grid2}>
        <Card title={t('bond.supports')} pill={`${b.supports.filter((x) => x.ok).length}/4`}>
          <ul className={css.findings}>
            {b.supports.map((x) => (
              <li key={x.id} className={cn(css.finding, x.ok ? css.sPass : css.sWarn)}>
                <span className={css.dot} aria-hidden />
                <span><span className={css.pill}>{x.planet} · {x.ok ? t('bond.stands') : t('bond.thin')}</span> {x.text} <span className={css.small}>({x.why})</span></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={t('bond.cycle')} tone={b.pressure >= 2 ? css.sWarn : undefined} pill={t('bond.pressure', { n: b.pressure })}>
          <SaturnArc lab={lab} />
          {b.phases ? (
            <div className={css.tableWrap}>
              <table className={css.table}>
                <thead><tr><th>{t('bond.years')}</th><th>{t('bond.phase')}</th><th>{t('timing.from')}</th><th>{t('timing.to')}</th></tr></thead>
                <tbody>
                  {b.phases.map((p) => (
                    <tr key={p.from} className={cn(p.current && css.rowOn, p.past && css.rowPast)} title={p.text}>
                      <td>{p.from}–{p.to}</td><td>{p.name}</td><td>{p.start}</td><td>{p.end}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className={css.small}>{t('bond.cycleHint')}</p>}
          <h4 className={css.subTitle}>{t('bond.transit')}</h4>
          <Findings items={b.transit} />
        </Card>
      </div>
      <div className={css.grid2}>
        <Card title={t('bond.triggers')} pill={String(b.triggers.length)}>
          <p className={css.text}>{b.triggers.length ? t('bond.triggersOn', { p: b.triggers.join(', ') }) : t('bond.noTriggers')}</p>
          <p className={css.small}>{t('bond.triggersHint')}</p>
        </Card>
        <Card title={t('bond.other')} tone={b.other.some((f) => f.tone === 'warn') ? css.sWarn : undefined} pill={String(b.other.length)}>
          {b.other.length ? <Findings items={b.other} /> : <p className={css.muted}>{t('bond.noOther')}</p>}
        </Card>
      </div>
    </div>
  )
}

// ── Eight houses ──

const WHEEL_HOUSES = [1, 2, 4, 5, 7, 8, 9, 11, 12]

/** The twelve houses as a ring (1st at the left, counter-clockwise); the marriage houses lit by their balance. */
export function HouseWheel({ lab }: { lab: MarriageLabResponse }) {
  const S = 260, C = S / 2, R1 = 58, R2 = 112
  const arc = (i: number) => {
    // House 1 sits just below the left horizon; houses run counter-clockwise, as in a drawn chart.
    const a1 = Math.PI - (i * Math.PI) / 6, a0 = a1 - Math.PI / 6
    const p = (r: number, a: number) => `${C + r * Math.cos(a)} ${C + r * Math.sin(a)}`
    return `M ${p(R1, a0)} L ${p(R2, a0)} A ${R2} ${R2} 0 0 1 ${p(R2, a1)} L ${p(R1, a1)} A ${R1} ${R1} 0 0 0 ${p(R1, a0)} Z`
  }
  const mid = (i: number, r: number) => { const a = Math.PI - (i + 0.5) * (Math.PI / 6); return [C + r * Math.cos(a), C + r * Math.sin(a)] as const }
  const f = lab.houseFocus
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className={css.radar} role="img" aria-label={f.text}>
      {Array.from({ length: 12 }, (_, i) => {
        const h = i + 1
        const row = lab.houses.find((r) => r.house === h)
        const [x, y] = mid(i, (R1 + R2) / 2)
        return (
          <g key={h} className={row ? TONE[row.tone] : undefined}>
            <path d={arc(i)} className={cn(css.wSeg, row && css.wSegOn, h === 7 && css.wSegKey)} />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" className={cn(css.wNum, row && css.wNumOn)}>{h}</text>
          </g>
        )
      })}
      <text x={C} y={C - 8} textAnchor="middle" className={css.poleSub}>1·5·9 {f.growth >= 0 ? '+' : ''}{f.growth}</text>
      <text x={C} y={C + 10} textAnchor="middle" className={css.poleSub}>4·7·8·12 {f.bond >= 0 ? '+' : ''}{f.bond}</text>
    </svg>
  )
}

export function EightHouses({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  return (
    <Card title={t('promise.eight')} pill={t(`promise.focus.${lab.houseFocus.lead}`)}>
      <div className={css.hero}>
        <div className={css.heroRadar}><HouseWheel lab={lab} /></div>
        <div className={css.heroCol}>
          <p className={css.text}>{lab.houseFocus.text}</p>
          <p className={css.small}>{t('promise.eightHint')}</p>
        </div>
      </div>
      <div className={css.tableWrap}>
        <table className={css.table}>
          <thead><tr><th>{t('promise.house')}</th><th>{t('promise.role')}</th><th>{t('promise.sign')}</th><th>{t('promise.lord')}</th><th>{t('promise.occupants')}</th><th>SAV</th><th>{t('promise.balance')}</th></tr></thead>
          <tbody>
            {WHEEL_HOUSES.map((n) => lab.houses.find((h) => h.house === n)).filter((h) => !!h).map((h) => (
              <tr key={h.house} className={cn(h.house === 7 && css.rowOn)}>
                <td><strong>{h.house}</strong></td><td>{h.role}</td><td>{h.signName}</td><td>{h.lord}<span className={css.small}> · {h.lordPlace}</span></td>
                <td>{h.occupants.join(', ') || '—'}</td><td>{h.sav ?? '—'}</td>
                <td><span className={cn(css.pill, TONE[h.tone])}>{h.balance > 0 ? `+${h.balance}` : h.balance}</span><span className={css.small}> {h.balanceReasons.join('; ')}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export function BphsCard({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const b = lab.bphs
  return (
    <Card title={t('promise.bphs')}>
      <p className={css.small}>{b.text}</p>
      <Findings items={[...b.lord, ...b.findings]} />
      {b.seventh.length > 0 && (
        <>
          <h4 className={css.subTitle}>{t('promise.inSeventh')}</h4>
          <ul className={css.findings}>
            {b.seventh.map((x) => <li key={x.id} className={cn(css.finding, css.sInfo)}><span className={css.dot} aria-hidden /><span><span className={css.pill}>{x.name} · {x.tendency}</span> {x.text}</span></li>)}
          </ul>
        </>
      )}
      {b.d9Seventh.length > 0 && <p className={css.small}>{t('promise.d9Seventh', { p: b.d9Seventh.map((x) => `${x.name} (${x.tendency})`).join(', ') })}</p>}
    </Card>
  )
}

const KARMIC_TONE = { karmic: css.sWarn!, soul: css.sPass!, mixed: css.sInfo!, open: css.sInfo! } as const

export function KarmicCard({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const k = lab.karmic
  return (
    <Card title={t('soul.karmic')} tone={KARMIC_TONE[k.kind]} pill={t(`soul.kind.${k.kind}`)}>
      <p className={css.text}>{k.text}</p>
      <div className={css.versus}>
        <div><h4 className={css.subTitle}>{t('soul.karmicSigns')}</h4>{k.karmic.length ? <Findings items={k.karmic} /> : <p className={css.small}>—</p>}</div>
        <div><h4 className={css.subTitle}>{t('soul.soulSigns')}</h4>{k.soul.length ? <Findings items={k.soul} /> : <p className={css.small}>—</p>}</div>
      </div>
    </Card>
  )
}

const LAYER_IDS = ['inner', 'manifest', 'binding'] as const

export function LayersCard({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const L = lab.layers
  return (
    <Card title={t('timing.layers')} tone={L.lit.length === 3 ? css.sPass : undefined} pill={t('timing.litCount', { n: L.lit.length })}>
      <div className={css.layerGrid} role="table" aria-label={L.text}>
        <span role="columnheader" />
        {LAYER_IDS.map((id) => <span key={id} role="columnheader" className={css.quadHead}>{L.names[id]}</span>)}
        {L.now.map((r) => (
          <LayerRowView key={r.level} label={`${r.level}: ${r.lord}`} on={r.layers} />
        ))}
      </div>
      <p className={css.text}>{L.text}</p>
      {L.dashaLord && (
        <>
          <h4 className={css.subTitle}>{t(L.dashaLord.married ? 'timing.lordAtWedding' : 'timing.lordNow', { p: L.dashaLord.lord, d: L.dashaLord.at })}</h4>
          <Findings items={L.dashaLord.findings} />
        </>
      )}
      {L.next.length > 0 && (
        <>
          <h4 className={css.subTitle}>{t('timing.layersNext')}</h4>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.period')}</th><th>{t('timing.from')}</th><th>{t('timing.to')}</th><th>{t('timing.age')}</th><th>{t('timing.layersCol')}</th></tr></thead>
              <tbody>{L.next.map((x) => <tr key={x.start}><td>{x.md} › {x.ad}</td><td>{x.start}</td><td>{x.end}</td><td>{x.age}</td><td>{x.layers.map((l) => L.names[l]).join(', ')}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  )
}
function LayerRowView({ label, on }: { label: string; on: string[] }) {
  return (
    <>
      <span role="rowheader" className={css.quadHead}>{label}</span>
      {LAYER_IDS.map((id) => <span key={id} role="cell" className={cn(css.layerCell, on.includes(id) && css.layerOn)} aria-label={on.includes(id) ? '●' : '○'} />)}
    </>
  )
}

// ── Moon ──

export function MoonTab({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const m = lab.moon
  const sm = lab.saturnMoon
  return (
    <div className={css.stack}>
      <Card title={t('moon.title', { s: m.signName, n: m.nakshatra })} tone={SECURITY_TONE[m.security]} pill={t(`security.${m.security}`)}>
        <div className={css.moonRow}>
          <div className={cn(css.moonDisc, m.waxing ? css.waxing : css.waning)} aria-hidden />
          <div>
            <p className={css.quote}>{m.text}</p>
            <p className={css.small}>{m.waxing ? t('moon.waxing') : t('moon.waning')} · {m.linked ? t('moon.linked') : t('moon.notLinked')}</p>
          </div>
        </div>
        <div className={css.versus}>
          <div><h4 className={css.subTitle}>{t('moon.links')}</h4><List items={m.linkReasons} />{!m.linkReasons.length && <p className={css.small}>—</p>}</div>
          <div><h4 className={css.subTitle}>{t('moon.insecurity')}</h4><List items={m.insecureReasons} />{!m.insecureReasons.length && <p className={css.small}>—</p>}</div>
        </div>
        {m.behaviours.length > 0 && <><h4 className={css.subTitle}>{t('moon.behaviours')}</h4><List items={m.behaviours} /></>}
      </Card>
      <Card title={t('moon.self')} tone={m.selfSufficient ? css.sInfo : undefined} pill={m.selfSufficient ? t('moon.yes') : t('moon.no')}>
        <List items={m.selfReasons} />
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('moon.combo')}</th><th>{t('moon.result')}</th></tr></thead>
            <tbody>{m.combos.map((x) => <tr key={x.id} className={cn(x.on && css.rowOn)}><td>{x.when}</td><td>{x.result}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      {sm ? (
        <Card title={t('moon.saturn')} tone={sm.state === 'stabilising' ? css.sPass : sm.state === 'suppressing' ? css.sFail : css.sWarn} pill={t(`saturn.${sm.state}`)}>
          <p className={css.small}>{t(`saturn.mode.${sm.mode}`)} · {sm.reasons.join(' · ')}</p>
          <p className={css.text}>{sm.text}</p>
          <h4 className={css.subTitle}>{t('moon.guidance')}</h4>
          <p className={css.text}>{sm.guidance}</p>
        </Card>
      ) : <Card title={t('moon.saturn')}><p className={css.muted}>{t('moon.noSaturn')}</p></Card>}
    </div>
  )
}

// ── Rules ──

export function Rules({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const u = lab.unmarried
  const jk = lab.jupiterKetu
  const top = lab.nakEnergy[0]?.count ?? 1
  return (
    <div className={css.stack}>
      <h2 className={css.groupTitle}>{t('rules.checks')}</h2>
      <Checks items={lab.checks} />
      <div className={css.grid2}>
        <Card title={t('rules.unmarried')} tone={UNMARRIED_TONE[u.level]} pill={t(`unmarried.${u.level}`)}>
          <Meter value={u.score} max={6} tone={UNMARRIED_TONE[u.level]} />
          <p className={css.text}>{u.text}</p>
          <Findings items={u.reasons} />
          <p className={css.small}>{u.question}</p>
        </Card>
        <Card title={t('rules.jk')} pill={jk ? t(`jk.${jk.outcome}`) : undefined}>
          {jk ? (
            <>
              <p className={css.small}>{jk.link} · {t(`jk.level.${jk.level}`)} · {t('jk.dominant', { p: jk.dominant === 'even' ? t('jk.even') : jk.dominant === 'Ju' ? t('jk.ju') : t('jk.ke') })}</p>
              <p className={css.text}>{jk.text}</p>
              <List items={jk.reasons} />
            </>
          ) : <p className={css.muted}>{t('rules.noJk')}</p>}
        </Card>
      </div>
      <Card title={t('rules.energy')}>
        <p className={css.small}>{t('rules.energyHint')}</p>
        <div className={css.stackTight}>
          {lab.nakEnergy.filter((x) => x.count > 0).map((x, i) => (
            <div key={x.lord} className={css.barRow}>
              <span className={cn(i === 0 && css.strongText)}>{x.name}</span>
              <Meter value={x.count} max={top} tone={i === 0 && x.count >= 3 ? css.sWarn : undefined} />
              <span className={css.num} title={x.members.join(', ')}>{x.count}</span>
            </div>
          ))}
        </div>
        <p className={css.small}>{lab.nakEnergy.filter((x) => x.count > 0).map((x) => `${x.name}: ${x.members.join(', ')}`).join(' · ')}</p>
      </Card>
    </div>
  )
}

// ── Timing ──

const MIN_AGE = 18, MAX_AGE = 60

/** The marriage ribbon: mahadashas, year heat, double transits, windows, now and the wedding. */
export function Ribbon({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const tm = lab.timing
  const W = 900, L = 40, R = 16, x = (age: number) => L + ((Math.min(MAX_AGE, Math.max(MIN_AGE, age)) - MIN_AGE) / (MAX_AGE - MIN_AGE)) * (W - L - R)
  const asOfAge = tm.now.age
  const marriedAge = lab.married ? lab.married.age : null
  const maxScore = Math.max(1, ...tm.years.map((y) => y.score))
  const minScore = Math.min(maxScore - 1, ...tm.years.map((y) => y.score))
  return (
    <svg viewBox={`0 0 ${W} 190`} className={css.ribbon} role="img" aria-label={tm.text}>
      <text x="4" y="30" className={css.axisNote}>{t('timing.rowDasha')}</text>
      <text x="4" y="72" className={css.axisNote}>{t('timing.rowYear')}</text>
      <text x="4" y="112" className={css.axisNote}>{t('timing.rowWindow')}</text>
      {tm.bands.map((b) => (
        <g key={b.start} className={b.sig ? css.sPass : css.sInfo}>
          <rect x={x(b.ageFrom)} y="16" width={Math.max(1, x(b.ageTo) - x(b.ageFrom) - 2)} height="24" rx="4" className={css.band} />
          {x(b.ageTo) - x(b.ageFrom) > 40 && <text x={x(b.ageFrom) + 6} y="32" className={css.bandText}>{b.lord}</text>}
        </g>
      ))}
      {tm.years.map((y) => (
        <g key={y.age}>
          <rect x={x(y.age) + 0.5} y="56" width={Math.max(1, x(y.age + 1) - x(y.age) - 1)} height="26" className={css.heat} style={{ opacity: 0.1 + 0.9 * ((y.score - minScore) / (maxScore - minScore)) }} />
          {y.house === 7 && <rect x={x(y.age) + 0.5} y="83" width={Math.max(1, x(y.age + 1) - x(y.age) - 1)} height="3" className={css.seventhTick} />}
          {y.double && <circle cx={(x(y.age) + x(y.age + 1)) / 2} cy="69" r="2.6" className={css.dbl} />}
        </g>
      ))}
      {tm.windows.map((w) => (
        <rect key={w.start} x={x(w.ageFrom)} y="100" width={Math.max(4, x(w.ageTo) - x(w.ageFrom))} height="18" rx="3" className={cn(css.win, w.past && css.winPast, w === tm.next && css.winNext)} />
      ))}
      {tm.maturity.filter((m) => m.age >= MIN_AGE && m.age <= MAX_AGE).map((m) => (
        <g key={m.id} className={m.marriage ? css.sWarn : css.sInfo}>
          <line x1={x(m.age)} x2={x(m.age)} y1="124" y2="134" className={css.matTick} />
          <text x={x(m.age)} y="146" textAnchor="middle" className={css.matText}>{m.name.slice(0, 2)}</text>
        </g>
      ))}
      {Array.from({ length: (MAX_AGE - MIN_AGE) / 6 + 1 }, (_, i) => MIN_AGE + i * 6).map((a) => (
        <text key={a} x={x(a)} y="176" textAnchor="middle" className={css.axisNote}>{a}</text>
      ))}
      {asOfAge >= MIN_AGE && asOfAge <= MAX_AGE && (
        <g><line x1={x(asOfAge)} x2={x(asOfAge)} y1="8" y2="160" className={css.nowLine} /><text x={x(asOfAge) + 3} y="10" className={css.nowText}>{t('timing.now')}</text></g>
      )}
      {marriedAge != null && marriedAge >= MIN_AGE && marriedAge <= MAX_AGE && (
        <g><line x1={x(marriedAge)} x2={x(marriedAge)} y1="8" y2="160" className={css.wedLine} /><text x={x(marriedAge) + 3} y="160" className={css.wedText}>{t('timing.wedding')}</text></g>
      )}
    </svg>
  )
}

export function Timing({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
  const tm = lab.timing
  const m = lab.married
  return (
    <div className={css.stack}>
      <Card title={t('timing.ribbon')}>
        <div className={css.wide}><Ribbon lab={lab} /></div>
        <div className={css.legend}>
          <span className={cn(css.legendItem, css.sPass)}><span className={css.swatch} />{t('timing.legendSig')}</span>
          <span className={css.legendItem}><span className={cn(css.swatch, css.swHeat)} />{t('timing.legendHeat')}</span>
          <span className={css.legendItem}><span className={cn(css.swatch, css.swDbl)} />{t('timing.legendDouble')}</span>
          <span className={css.legendItem}><span className={cn(css.swatch, css.swSeven)} />{t('timing.legendSeventh')}</span>
          <span className={css.legendItem}><span className={cn(css.swatch, css.swWin)} />{t('timing.legendWindow')}</span>
        </div>
        <p className={css.text}>{tm.text}</p>
      </Card>

      <Card title={t('timing.now')} tone={tm.now.venusSet ? css.sWarn : undefined}>
        <div className={css.chips}>
          {tm.now.periods.map((p) => <span key={p.level} className={cn(css.pill, p.sig ? css.sPass : css.sInfo)}>{p.level}: {p.lord}</span>)}
          <span className={css.pill}>{t('timing.yearHouse', { h: tm.now.yearHouse })}</span>
        </div>
        <p className={css.text}>{tm.now.text}</p>
      </Card>

      <LayersCard lab={lab} />

      {m && (
        <Card title={t('timing.married', { d: m.date })} pill={t('timing.ageAt', { a: m.age })}>
          <div className={css.chips}>{m.periods.map((p) => <span key={p.level} className={cn(css.pill, p.sig ? css.sPass : css.sInfo)}>{p.level}: {p.lord}</span>)}</div>
          <Findings items={m.findings} />
          <p className={css.text}>{m.seven}</p>
          {m.ten && <p className={css.text}>{m.ten}</p>}
          <h4 className={css.subTitle}>{t('timing.venusPeriods')}</h4>
          <p className={css.small}>{t('timing.venusPeriodsHint')}</p>
          {m.venusPeriods.length ? (
            <ul className={css.list}>{m.venusPeriods.map((v) => <li key={v.start} className={cn(v.current && css.strongText)}>{v.lord} · {v.start} → {v.end}</li>)}</ul>
          ) : <p className={css.muted}>—</p>}
        </Card>
      )}

      <Card title={t('timing.windows')}>
        {tm.windows.length ? (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.from')}</th><th>{t('timing.to')}</th><th>{t('timing.age')}</th><th>{t('timing.score')}</th><th>{t('timing.why')}</th></tr></thead>
              <tbody>
                {tm.windows.map((w) => (
                  <tr key={w.start} className={cn(w === tm.next && css.rowOn, w.past && css.rowPast)}>
                    <td>{w.start}</td><td>{w.end}</td><td className={css.nowrap}>{Math.floor(w.ageFrom)}–{Math.ceil(w.ageTo)}</td><td>{w.score}</td><td>{w.reasons.join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={css.muted}>{t('timing.noWindow')}</p>}
      </Card>

      <div className={css.grid2}>
        <Card title={t('timing.navtara')}>
          <p className={css.small}>{lab.navtara.text}</p>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.planet')}</th><th>{t('timing.tara')}</th></tr></thead>
              <tbody>{lab.navtara.natal.map((r) => <tr key={r.id} className={cn(r.marriage && css.rowOn)}><td>{r.name}</td><td><span className={cn(css.dot, TONE[r.tone])} aria-hidden />{r.tara}. {r.taraName}</td></tr>)}</tbody>
            </table>
          </div>
          {lab.navtara.now.length > 0 && (
            <>
              <h4 className={css.subTitle}>{t('timing.taraNow')}</h4>
              <div className={css.chips}>{lab.navtara.now.map((r) => <span key={r.id} className={cn(css.pill, TONE[r.tone])}>{r.name}: {r.taraName}</span>)}</div>
            </>
          )}
        </Card>
        <Card title={t('timing.platform')}>
          <p className={css.text}>{lab.platform.text}</p>
          {lab.platform.yogakaraka && lab.platform.yogakaraka.periods.length > 0 && (
            <ul className={css.list}>{lab.platform.yogakaraka.periods.map((x) => <li key={x.start}>{x.level} · {x.start} → {x.end}</li>)}</ul>
          )}
          <List items={lab.platform.rules} />
        </Card>
      </div>

      <div className={css.grid2}>
        <Card title={t('timing.significators')}>
          <p className={css.small}>{t('timing.significatorsHint')}</p>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.planet')}</th><th>{t('timing.weight')}</th><th>{t('timing.why')}</th></tr></thead>
              <tbody>{tm.significators.map((s) => <tr key={s.id}><td><strong>{s.name}</strong></td><td>{s.weight}</td><td>{s.why.join(', ')}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
        <Card title={t('timing.maturity')}>
          <p className={css.small}>{t('timing.maturityHint')}</p>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('timing.planet')}</th><th>{t('timing.age')}</th><th>{t('timing.date')}</th></tr></thead>
              <tbody>{tm.maturity.map((x) => <tr key={x.id} className={cn(x.marriage && css.rowOn, x.past && !x.marriage && css.rowPast)}><td>{x.name}</td><td>{x.age}</td><td>{x.date}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}

// ── Partner ──

export function Partner({ lab, onPick }: { lab: MarriageLabResponse; onPick?: () => void }) {
  const t = useTranslations('marriageLab')
  const p = lab.partner
  if (!p) {
    return (
      <div className={css.empty}>
        <h2 className={css.groupTitle}>{t('partner.emptyTitle')}</h2>
        <p className={css.intro}>{t('partner.emptyBody')}</p>
        {onPick && <button type="button" className="btn btn-primary" onClick={onPick}>{t('page.pickPartner')}</button>}
      </div>
    )
  }
  const v = lab.view
  const a = p.ashtakoot
  const deep = p.deep
  const bandTone = a?.band === 'ideal' ? css.sPass : a?.band === 'below_minimum' ? css.sWarn : css.sInfo
  return (
    <div className={css.stack}>
      <div className={css.grid2}>
        <Card title={p.name} pill={t('partner.bond', { n: p.bond })}>
          <dl className={css.dl}>
            <dt>{t('overview.lagna')}</dt><dd>{p.lagna}</dd>
            <dt>{t('overview.moon')}</dt><dd>{p.moon}</dd>
          </dl>
          <Meter value={p.bond} max={10} tone={p.bond >= 5 ? css.sPass : p.bond >= 2 ? css.sWarn : css.sInfo} />
          <p className={css.text}>{p.text}</p>
        </Card>
        <Card title={t('partner.rin')}>
          <div className={css.barRow}><span>{t('partner.you')}</span><Meter value={p.selfRin} max={Math.max(3, p.selfRin, p.partnerRin)} tone={css.sWarn} /><span className={css.num}>{p.selfRin}</span></div>
          <div className={css.barRow}><span>{t('partner.them')}</span><Meter value={p.partnerRin} max={Math.max(3, p.selfRin, p.partnerRin)} tone={css.sWarn} /><span className={css.num}>{p.partnerRin}</span></div>
          <List items={p.partnerRinItems.map((x) => `${x.kindName}: ${x.text}`)} />
        </Card>
      </div>

      {a ? (
        <Card title={t('partner.ashtakoot')} tone={bandTone} pill={`${a.total} / 36`}>
          <p className={css.small}>{t('partner.boyGirl', { boy: a.boyName, girl: a.girlName })}</p>
          <Meter value={a.total} max={36} tone={bandTone} />
          <p className={css.text}><strong>{a.bandLabel}</strong> — {a.bandDetail}</p>
          <p className={css.small}>{a.stageNote}</p>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead>
                <tr>
                  <th>{t('partner.kuta')}</th>
                  <th>{t('partner.points')}</th>
                  <th>{t('partner.pair')}</th>
                  <th>{t('partner.insight')}</th>
                </tr>
              </thead>
              <tbody>
                {a.rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      {r.dosha ? <span className={css.pill}> {t('partner.dosha')}</span> : null}
                    </td>
                    <td>{r.points}/{r.max}</td>
                    <td>{r.p1} · {r.p2}</td>
                    <td>
                      {r.insight}
                      {r.notes[0] ? <div className={css.small}>{r.notes[0]}</div> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4 className={css.subTitle}>{t('partner.layers')}</h4>
          <dl className={css.dl}>
            <dt>{t('partner.psychology')}</dt><dd>{a.layers.psychology}</dd>
            <dt>{t('partner.energy')}</dt><dd>{a.layers.energy}</dd>
            <dt>{t('partner.karma')}</dt><dd>{a.layers.karma}</dd>
          </dl>
          <p className={css.muted}>{a.disclaimer}</p>
        </Card>
      ) : (
        <Card title={t('partner.ashtakoot')} tone={css.sWarn}>
          <p className={css.muted}>{t('partner.noAshtakoot')}</p>
        </Card>
      )}

      {deep && (
        <Card title={t('partner.deep')} pill={deep.stageLabel}>
          <p className={css.text}>{deep.summary}</p>
          <div className={css.barRow}>
            <span>{t('partner.chemistry')}</span>
            <Meter value={deep.chemistryScore} max={10} tone={deep.chemistryScore >= 6 ? css.sPass : deep.chemistryScore >= 3 ? css.sWarn : css.sInfo} />
            <span className={css.num}>{deep.chemistryScore}</span>
          </div>
          <p className={css.small}>{deep.chemistryLabel}</p>
          {deep.priorities.length > 0 && (
            <>
              <h4 className={css.subTitle}>{t('partner.priorities')}</h4>
              <List items={deep.priorities} />
            </>
          )}

          {deep.tara && (
            <>
              <h4 className={css.subTitle}>{t('partner.tara')}</h4>
              <dl className={css.dl}>
                <dt>{t('partner.taraBoy')}</dt>
                <dd>{deep.tara.fromBoy} — {deep.tara.fromBoyMeaning}</dd>
                <dt>{t('partner.taraGirl')}</dt>
                <dd>{deep.tara.fromGirl} — {deep.tara.fromGirlMeaning}</dd>
              </dl>
              <p className={css.small}>{deep.tara.note}</p>
            </>
          )}

          {deep.nakshatra && (
            <>
              <h4 className={css.subTitle}>{t('partner.nakshatra')}</h4>
              <dl className={css.dl}>
                <dt>{t('partner.you')}</dt><dd>{deep.nakshatra.selfNak}</dd>
                <dt>{t('partner.them')}</dt><dd>{deep.nakshatra.partnerNak}</dd>
                <dt>{t('partner.triangle')}</dt>
                <dd>{deep.nakshatra.triangleGroup} ({deep.nakshatra.triangleLord})</dd>
              </dl>
              <p className={css.small}>{deep.nakshatra.triangleNote}</p>
              {deep.nakshatra.magnetic && <p className={css.small}>{deep.nakshatra.magnetic}</p>}
              {deep.nakshatra.axisNote && <p className={css.small}>{deep.nakshatra.axisNote}</p>}
              {deep.nakshatra.sparkNote && <p className={css.small}>{deep.nakshatra.sparkNote}</p>}
              {deep.nakshatra.sameVenusNote && <p className={css.small}>{deep.nakshatra.sameVenusNote}</p>}
              <p className={css.small}>{deep.nakshatra.moonKetu.note}</p>
              {deep.nakshatra.soulmateHint && <p className={css.small}>{deep.nakshatra.soulmateHint}</p>}
              {deep.nakshatra.challengingHint && <p className={css.small}>{deep.nakshatra.challengingHint}</p>}
            </>
          )}

          {deep.crossFindings.length > 0 && (
            <>
              <h4 className={css.subTitle}>{t('partner.crossChart')}</h4>
              <Findings items={deep.crossFindings} />
            </>
          )}

          {deep.manglik && (
            <>
              <h4 className={css.subTitle}>{t('partner.manglik')}</h4>
              <dl className={css.dl}>
                <dt>{t('partner.you')}</dt><dd>{deep.manglik.selfLabel}</dd>
                <dt>{t('partner.them')}</dt><dd>{deep.manglik.partnerLabel}</dd>
              </dl>
              <p className={css.text}><strong>{deep.manglik.pairLabel}</strong> — {deep.manglik.pairDetail}</p>
              {deep.manglik.partnerCancels.length > 0 && (
                <List items={deep.manglik.partnerCancels} />
              )}
            </>
          )}

          {deep.intimacy12 && (
            <>
              <h4 className={css.subTitle}>{t('partner.intimacy12')}</h4>
              <dl className={css.dl}>
                <dt>{t('partner.you')}</dt><dd>{deep.intimacy12.self}</dd>
                <dt>{t('partner.them')}</dt><dd>{deep.intimacy12.partner}</dd>
              </dl>
              <p className={css.small}>{deep.intimacy12.note}</p>
            </>
          )}

          {deep.longevity && (
            <>
              <h4 className={css.subTitle}>{t('partner.longevity')}</h4>
              <p className={css.small}>{deep.longevity.summary}</p>
            </>
          )}
          {deep.dashaPair && (
            <>
              <h4 className={css.subTitle}>{t('partner.dashaPair')}</h4>
              <p className={css.small}>{deep.dashaPair.summary}</p>
            </>
          )}
          {deep.varnamala && (
            <>
              <h4 className={css.subTitle}>{t('partner.varnamala')}</h4>
              <p className={css.small}>{deep.varnamala.summary}</p>
            </>
          )}

          {deep.houses.length > 0 && (
            <>
              <h4 className={css.subTitle}>{t('partner.houses')}</h4>
              <div className={css.tableWrap}>
                <table className={css.table}>
                  <thead>
                    <tr>
                      <th>{t('promise.house')}</th>
                      <th>{t('partner.houseMatch')}</th>
                      <th>{t('partner.insight')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deep.houses.map((h) => (
                      <tr key={h.house}>
                        <td>{h.house} · {h.name}</td>
                        <td>{h.matched ? t('partner.matched') : t('partner.uneven')}</td>
                        <td>{h.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {deep.findings.length > 0 && (
            <>
              <h4 className={css.subTitle}>{t('partner.deepFindings')}</h4>
              <Findings items={deep.findings} />
            </>
          )}
        </Card>
      )}

      <Card title={t('partner.links')}>
        {p.links.length ? <Findings items={p.links} /> : <p className={css.muted}>{t('partner.noLinks')}</p>}
      </Card>
      <div className={css.grid3}>
        {v.partnerCharts.map((c) => (
          <div key={c.id} className={css.card}>
            <h3 className={css.cardTitle}><span className={css.pill}>{c.id}</span>{p.name}</h3>
            <div className={css.chartBox}><ChakraSelector ascRashi={c.asc} grahas={c.grahas} vargaName={c.id} moonNakIndex={0} defaultStyle="north" size={280} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Notes ──

export function Notes({ lab }: { lab: MarriageLabResponse }) {
  const t = useTranslations('marriageLab')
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
              <tbody>{b.rows.map((r, i) => <tr key={`${i}-${r[0]}`}>{r.map((x, j) => <td key={j}>{j === 0 && b.head.length > 1 ? <strong>{x}</strong> : x}</td>)}</tr>)}</tbody>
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
