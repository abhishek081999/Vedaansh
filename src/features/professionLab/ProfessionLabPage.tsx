'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/professionLab/ProfessionLabPage.tsx
//  /profession-lab — Advanced Profession lab for power users and admins.
//  Charts, dasha, strength and ashtakavarga first, then the career reading
//  built on the server. The role is checked here for the UI and again on
//  the server (MongoDB) before anything is sent.
// ─────────────────────────────────────────────────────────────

import { Fragment, useState, type ReactNode } from 'react'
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
import { ShadbalaTable } from '@/features/strength/ShadbalaTable'
import { BhavaBalaTable } from '@/features/strength/BhavaBalaTable'
import { VimsopakaBalaPanel } from '@/features/strength/VimsopakaBalaPanel'
import { AshtakavargaGrid } from '@/features/ashtakavarga/AshtakavargaGrid'
import { cn } from '@/lib/ui/cn'
import type { Check, ComboHit, Finding, LibrarySection, NoteBlock, Phase, ProfessionLabResponse, Tone } from '@/lib/engine/professionLab'
import { useProfessionLab } from '@/features/professionLab/queries'
import css from './ProfessionLabPage.module.css'

type Tab = 'overview' | 'charts' | 'strength' | 'ashtakavarga' | 'structure' | 'paths' | 'planets' | 'nakshatras' | 'karma' | 'medical' | 'timing' | 'notes'
const TABS: Tab[] = ['overview', 'charts', 'strength', 'ashtakavarga', 'structure', 'paths', 'planets', 'nakshatras', 'karma', 'medical', 'timing', 'notes']

const TONE: Record<Tone, string> = { pass: css.sPass!, warn: css.sWarn!, fail: css.sFail!, info: css.sInfo! }
const PHASE: Record<Phase, string> = { entry: css.pEntry!, growth: css.pGrowth!, break: css.pBreak!, peak: css.pPeak!, steady: css.sInfo! }
const LEVEL_TONE = { strong: css.sPass!, moderate: css.sWarn!, weak: css.sInfo! } as const

export default function ProfessionLabPage() {
  const t = useTranslations('professionLab')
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
  const t = useTranslations('professionLab')
  const { chart } = useChart()
  const { lang } = useLang()
  const [asOf, setAsOf] = useState('')
  const [tab, setTab] = useState<Tab>('overview')
  const query = useProfessionLab(chart, lang, asOf || null, true)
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

          {tab === 'overview' && <Overview lab={data} />}
          {tab === 'charts' && <Charts lab={data} />}
          {tab === 'strength' && <Strength lab={data} />}
          {tab === 'ashtakavarga' && <Ashtakavarga lab={data} />}
          {tab === 'structure' && <Structure lab={data} />}
          {tab === 'paths' && <Paths lab={data} />}
          {tab === 'planets' && <Planets lab={data} />}
          {tab === 'nakshatras' && <Nakshatras lab={data} />}
          {tab === 'karma' && <Karma lab={data} />}
          {tab === 'medical' && <Medical lab={data} />}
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
  const t = useTranslations('professionLab')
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

function Meter({ value, label, tone }: { value: number; label: string; tone?: string }) {
  return (
    <div className={cn(css.barRow, tone)}>
      <span>{label}</span>
      <div className={css.meter} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={value}><span style={{ width: `${Math.min(100, value * 10)}%` }} /></div>
      <span className={css.muted}>{value}</span>
    </div>
  )
}

function ComboCards({ items }: { items: ComboHit[] }) {
  const t = useTranslations('professionLab')
  if (!items.length) return <p className={css.muted}>{t('planets.noCombos')}</p>
  return (
    <div className={css.grid2}>
      {items.map((c) => (
        <Card key={c.id} title={c.planets.join(' + ')} tone={LEVEL_TONE[c.level]} pill={t(`level.${c.level}`)}>
          <p className={css.text}><strong>{c.fields}</strong></p>
          <p className={css.small}>{c.where}{c.careerLink ? ` · ${t('planets.careerLink')}` : ''}{c.inD10 ? ` · ${t('planets.inD10')}` : ''}</p>
          <p className={css.small}>{c.note}</p>
        </Card>
      ))}
    </div>
  )
}

// ── Overview ──

export function Professions({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const v = lab.professions
  const LEVEL = { strong: css.sPass, likely: css.sInfo, possible: css.sWarn } as const
  return (
    <section className={css.stack}>
      <h2 className={css.groupTitle}>{t('professions.title')}</h2>
      <p className={css.intro}>{v.note} {v.mode}</p>
      <div className={css.grid3}>
        {v.picks.map((p, i) => (
          <Card key={p.id} title={<><span className={css.rank}>{i + 1}</span>{p.name}</>} tone={LEVEL[p.level]} pill={t(`professions.${p.level}`)}>
            <Meter value={p.score / 10} label={t('professions.match')} tone={LEVEL[p.level]} />
            <p className={css.text}>{t('professions.examples', { e: p.examples })}</p>
            <p className={css.small}>{t('professions.why')}</p>
            <List items={p.why} />
          </Card>
        ))}
      </div>
    </section>
  )
}

export function Overview({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const o = lab.overview
  const m = lab.moment
  return (
    <div className={css.stack}>
      <div className={css.grid3}>
        <Card title={t('overview.keyPoints')}>
          <dl className={css.dl}>
            <dt>{t('overview.lagna')}</dt><dd>{o.lagna}</dd>
            <dt>{t('overview.lagnaLord')}</dt><dd>{o.lagnaLord}</dd>
            <dt>{t('overview.tenth')}</dt><dd>{o.tenth}</dd>
            <dt>{t('overview.tenthLord')}</dt><dd>{o.tenthLord}</dd>
            <dt>{t('overview.moon')}</dt><dd>{o.moon}</dd>
          </dl>
        </Card>
        <Card title={t('overview.roles')}>
          <ul className={css.list}>
            {o.topRoles.map((r, i) => <li key={r.id}><span className={css.rank}>{i + 1}</span><strong>{r.name}</strong> — {r.role} <span className={css.muted}>({r.score})</span></li>)}
          </ul>
          <p className={css.small}>{t('overview.rolesHint')}</p>
        </Card>
        <Card title={t('overview.now', { date: m.date })} tone={PHASE[m.phase]} pill={t(`phase.${m.phase}`)}>
          <ul className={css.list}>
            {m.periods.map((p) => <li key={p.level}><strong>{p.level}:</strong> {p.lord} <span className={css.muted}>({p.start} → {p.end})</span></li>)}
          </ul>
          <p className={css.text}>{m.text}</p>
        </Card>
      </div>
      <Professions lab={lab} />
      <Card title={t('overview.reading')}>
        <List items={o.headline} />
      </Card>
      <div className={css.versus}>
        <Card title={t('paths.job')} tone={lab.workMode.job >= lab.workMode.business ? css.sPass : css.sInfo}>
          <div className={css.big}>{lab.workMode.job}</div>
          <List items={lab.workMode.jobReasons} />
        </Card>
        <Card title={t('paths.business')} tone={lab.workMode.business > lab.workMode.job ? css.sPass : css.sInfo}>
          <div className={css.big}>{lab.workMode.business}</div>
          <List items={lab.workMode.businessReasons} />
        </Card>
      </div>
    </div>
  )
}

// ── Charts and dasha ──

export function Charts({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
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

// ── Strength ──

export function Strength({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const v = lab.view
  const s = lab.strength
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('strength.intro')}</p>
      <Card title={t('strength.career')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('strength.planet')}</th><th>{t('strength.rupas')}</th><th>{t('strength.dignity')}</th><th>D10</th><th>{t('strength.vimsopaka')}</th><th>{t('strength.power')}</th></tr></thead>
            <tbody>
              {s.planets.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td className={css.nowrap}>{p.rupas != null && p.required != null ? t('strength.rupaValue', { r: p.rupas, req: p.required, pct: p.pct ?? 0 }) : '—'}</td>
                  <td>{p.dignity}</td>
                  <td>{p.d10}</td>
                  <td>{p.vimsopaka ?? '—'}</td>
                  <td><span className={cn(css.pill, p.power >= 6.5 ? css.sPass : p.power >= 4.5 ? css.sInfo : css.sWarn)}>{p.power}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.small}>{t('strength.powerHint')}</p>
      </Card>
      {v.shadbala && <Card title={t('strength.shadbala')}><div className={css.wide}><ShadbalaTable shadbala={v.shadbala} dashaNodes={v.vimshottari} grahas={v.grahas} ascRashi={v.ascRashi} /></div></Card>}
      {v.bhavaBala && <Card title={t('strength.bhavaBala')}><div className={css.wide}><BhavaBalaTable bhavaBala={v.bhavaBala} /></div></Card>}
      {v.vimsopaka && <Card title={t('strength.vimsopakaTitle')}><VimsopakaBalaPanel vimsopaka={v.vimsopaka} userPlan="platinum" /></Card>}
    </div>
  )
}

// ── Ashtakavarga ──

export function Ashtakavarga({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const v = lab.view
  const s = lab.strength
  return (
    <div className={css.stack}>
      <Card title={t('av.career')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('av.house')}</th><th>{t('av.theme')}</th><th>{t('av.sav')}</th><th>{t('av.bhava')}</th></tr></thead>
            <tbody>
              {s.houses.map((h) => (
                <tr key={h.house}>
                  <td>{h.house}</td>
                  <td>{h.theme}</td>
                  <td>{h.sav != null ? <span className={cn(css.pill, TONE[h.band])}>{h.sav}</span> : '—'}</td>
                  <td className={css.nowrap}>{h.rupa != null ? t('av.rupa', { r: h.rupa }) : '—'}{h.strong != null && <span className={css.muted}> · {t(h.strong ? 'av.strong' : 'av.weak')}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.small}>{t('av.bands')}</p>
        {s.tenthLordBav && <p className={css.text}>{t('av.tenthLordBav', { p: s.tenthLordBav.planet, n: s.tenthLordBav.bindus ?? '—' })}</p>}
        {s.savTotal != null && <p className={css.small}>{t('av.total', { n: s.savTotal })}</p>}
      </Card>
      {s.rules.length > 0 && <><h2 className={css.groupTitle}>{t('av.rules')}</h2><Checks items={s.rules} /></>}
      {v.ashtakavarga
        ? <AshtakavargaGrid ashtakavarga={v.ashtakavarga} ascRashi={v.ascRashi} transitGrahas={v.grahas} grahas={v.grahas} janmaNakshatraIndex={v.moonNak} dashaLord={v.currentMd ?? undefined} userPlan="platinum" />
        : <p className={css.muted}>{t('av.none')}</p>}
    </div>
  )
}

// ── Structure (the method) ──

export function Structure({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('structure.intro')}</p>
      {lab.structure.map((s, i) => (
        <div key={s.id} className={cn(css.card, css.step)}>
          <span className={css.stepNo}>{i + 1}</span>
          <div>
            <h3 className={css.cardTitle}>{s.title}{s.houses.length > 0 && <span className={css.pill}>{t('structure.houses', { h: s.houses.join(', ') })}</span>}</h3>
            <p className={css.small}>{s.teaching}</p>
            <Findings items={s.findings} />
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Paths: job or business, avenues, hierarchy, indicators, education ──

export function Paths({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const w = lab.workMode
  return (
    <div className={css.stack}>
      <Card title={t('paths.mode')} pill={t(`paths.verdict.${w.verdict}`)} tone={css.sInfo}>
        <p className={css.text}>{w.verdictText}</p>
        <List items={w.notes} />
      </Card>
      <h2 className={css.groupTitle}>{t('paths.avenues')}</h2>
      <Checks items={lab.avenues} />
      <h2 className={css.groupTitle}>{t('paths.tenthLinks')}</h2>
      <p className={css.intro}>{t('paths.tenthLinksHint')}</p>
      <Checks items={lab.tenthLinks} />
      <h2 className={css.groupTitle}>{t('paths.recipes')}</h2>
      <p className={css.intro}>{t('paths.recipesHint')}</p>
      <Checks items={lab.recipes} />
      <h2 className={css.groupTitle}>{t('paths.sectors')}</h2>
      <p className={css.intro}>{t('paths.sectorsHint')}</p>
      <Checks items={lab.sectors} />
      <h2 className={css.groupTitle}>{t('paths.classical')}</h2>
      <p className={css.intro}>{t('paths.classicalHint')}</p>
      {lab.classical.length ? <Checks items={lab.classical} /> : <p className={css.muted}>{t('paths.noClassical')}</p>}
      <h2 className={css.groupTitle}>{t('paths.hierarchy')}</h2>
      <p className={css.intro}>{lab.hierarchy.stage}</p>
      <Checks items={lab.hierarchy.checks} />
      <h2 className={css.groupTitle}>{t('paths.indicators')}</h2>
      <Checks items={lab.indicators} />
      <h2 className={css.groupTitle}>{t('paths.education')}</h2>
      <Checks items={lab.education} />
    </div>
  )
}

// ── Planets: roles, combinations, signs ──

export function Planets({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const ranked = [...lab.planets].sort((a, b) => a.rank - b.rank)
  const max = Math.max(...ranked.map((p) => p.roleScore), 10)
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('planets.intro')}</p>
      <Card title={t('planets.dominance')}>
        {ranked.map((p) => <Meter key={p.id} label={p.name} value={Math.round((p.roleScore / max) * 100) / 10} tone={p.rank <= 3 ? css.sPass : css.sInfo} />)}
        <p className={css.small}>{t('planets.dominanceHint')}</p>
      </Card>
      <div className={cn(css.card, css.tableWrap)}>
        <table className={css.table}>
          <thead>
            <tr><th>#</th><th>{t('planets.planet')}</th><th>{t('planets.place')}</th><th>{t('planets.nakshatra')}</th><th>{t('planets.dignity')}</th><th>D10</th><th>{t('planets.rules')}</th><th>{t('planets.functional')}</th></tr>
          </thead>
          <tbody>
            {ranked.map((p) => (
              <tr key={p.id}>
                <td>{p.rank}</td>
                <td className={css.nowrap}><strong>{p.name}</strong>{p.retro && <span className={css.flag}>{t('planets.retro')}</span>}{p.combust && <span className={css.flag}>{t('planets.combust')}</span>}</td>
                <td className={css.nowrap}>{p.signName} {p.degree}° · {t('planets.house', { h: p.house })}</td>
                <td>{p.nakshatra} <span className={css.muted}>({p.nakLord})</span></td>
                <td>{p.dignity}{p.rupas != null && p.required != null && <div className={css.muted}>{t('planets.rupas', { r: p.rupas, req: p.required })}</div>}</td>
                <td className={css.nowrap}>{p.d10.signName} · {p.d10.house} · {p.d10.dignity}</td>
                <td>{p.rules.join(', ') || '—'}</td>
                <td><span className={cn(css.pill, p.functional.nature === 'benefic' ? css.sPass : p.functional.nature === 'malefic' ? css.sFail : p.functional.nature === 'mixed' ? css.sWarn : css.sInfo)}>{t(`planets.nature.${p.functional.nature}`)}</span>{p.functional.yogakaraka && <span className={css.flag}>{t('planets.yogakaraka')}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={css.grid2}>
        {ranked.map((p) => (
          <details key={p.id} className={cn(css.card, p.rank <= 3 ? css.sPass : css.sInfo, css.toned)}>
            <summary className={css.summary}><span className={css.rank}>{p.rank}</span><strong>{p.name}</strong> — {p.role}</summary>
            <p className={css.text}>{p.psychology}</p>
            <h4 className={css.subTitle}>{t('planets.domains')}</h4>
            <p className={css.text}>{p.domains}</p>
            <h4 className={css.subTitle}>{t('planets.functionalTitle')}</h4>
            <p className={css.small}>{p.functional.text}</p>
          </details>
        ))}
      </div>
      <h2 className={css.groupTitle}>{t('planets.pillars')}</h2>
      <p className={css.intro}>{t('planets.pillarsIntro')}</p>
      <div className={cn(css.card, css.tableWrap)}>
        <table className={css.table}>
          <thead><tr><th>{t('planets.planet')}</th><th>{t('planets.pillarWhat')}</th><th>{t('planets.pillarWhere')}</th><th>{t('planets.pillarHow')}</th></tr></thead>
          <tbody>
            {lab.pillars.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.name}</strong><div className={css.muted}>{p.why}</div></td>
                <td>{p.skill}<div className={css.muted}>{t('planets.pillarWork', { w: p.work })}</div><div className={css.muted}>{t('planets.pillarStudy', { s: p.study })}</div></td>
                <td>{t('planets.house', { h: p.house })} — {p.field}</td>
                <td>{p.signName}: {p.how}{p.note && <div className={css.muted}>{p.note}</div>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className={css.groupTitle}>{t('planets.combos')}</h2>
      <p className={css.intro}>{t('planets.combosIntro')}</p>
      <ComboCards items={lab.combos} />
      <h2 className={css.groupTitle}>{t('planets.signs')}</h2>
      <Card title={t('planets.element', { e: t(`element.${lab.signs.element}`) })}>
        <p className={css.text}>{lab.signs.elementText}</p>
        {(['fire', 'earth', 'air', 'water'] as const).map((e) => <Meter key={e} label={t(`element.${e}`)} value={lab.signs.tally[e]} />)}
      </Card>
      <div className={cn(css.card, css.tableWrap)}>
        <table className={css.table}>
          <thead><tr><th>{t('planets.planet')}</th><th>{t('planets.why')}</th><th>{t('planets.sign')}</th><th>{t('planets.style')}</th></tr></thead>
          <tbody>{lab.signs.rows.map((r) => <tr key={`${r.planet}-${r.why}`}><td>{r.planet}</td><td>{r.why}</td><td>{r.signName} · {r.element}</td><td>{r.style}</td></tr>)}</tbody>
        </table>
      </div>
      {lab.signs.special.length > 0 && <Card title={t('planets.signSpecial')}><Findings items={lab.signs.special} /></Card>}
    </div>
  )
}

// ── Karma, D10, functional, family ──

export function Nakshatras({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const n = lab.nakshatras
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('nak.intro')}</p>
      <div className={css.grid2}>
        {n.reads.map((r) => (
          <Card key={r.id} title={<>{r.planet} · {r.nakshatra}</>} tone={r.id === 'tenth' ? TONE.pass : TONE.info} pill={t('nak.pada', { p: r.pada, s: r.padaSign })}>
            <p className={css.small}>{r.role}</p>
            <p className={css.text}><strong>{r.core}</strong> — {r.style}. {r.power}.</p>
            <p className={css.text}>{t('nak.fields', { f: r.fields })}</p>
            <p className={css.small}>{t('nak.meta', { g: r.gana, grp: r.group, l: r.lord })}</p>
            <p className={css.small}>{t('nak.padaStyle', { s: r.padaSign, x: r.padaStyle })}</p>
            {r.special.map((x) => <p key={x} className={css.text}>{x}</p>)}
            {r.caution && <p className={css.text}>{r.caution}</p>}
            <p className={css.muted}>{r.pitfall}</p>
          </Card>
        ))}
      </div>
      <Checks items={[n.meet]} />
      {n.specials.length > 0 && <Card title={t('nak.specials')}><List items={n.specials} /></Card>}
      <h2 className={css.groupTitle}>{t('nak.table')}</h2>
      <p className={css.intro}>{t('nak.tableHint')}</p>
      <div className={cn(css.card, css.tableWrap)}>
        <table className={css.table}>
          <thead><tr><th>#</th><th>{t('nak.colName')}</th><th>{t('nak.colGana')}</th><th>{t('nak.colGroup')}</th><th>{t('nak.colCore')}</th><th>{t('nak.colFields')}</th></tr></thead>
          <tbody>
            {n.table.map((r) => (
              <tr key={r.n} className={cn(r.here.length > 0 && css.rowOn)}>
                <td>{r.n}</td>
                <td><strong>{r.name}</strong><div className={css.muted}>{r.lord}</div>{r.here.length > 0 && <div className={css.small}>{r.here.join(', ')}</div>}</td>
                <td>{r.gana}</td>
                <td>{r.group}</td>
                <td>{r.core}<div className={css.muted}>{r.style}</div></td>
                <td>{r.fields}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Karma({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const k = lab.karma
  const d = lab.d10
  const f = lab.functional
  return (
    <div className={css.stack}>
      <div className={css.grid3}>
        {k.layers.map((l) => <Card key={l.id} title={l.title}><p className={css.text}>{l.text}</p></Card>)}
      </div>
      <div className={css.grid2}>
        <Card title={t('karma.alignment')} pill={`${k.alignment.score}/3`} tone={k.alignment.score >= 2 ? css.sPass : k.alignment.score === 1 ? css.sWarn : css.sFail}>
          <dl className={css.dl}>{k.alignment.lords.map((l) => <Fragment key={l.label}><dt>{l.label}</dt><dd>{l.lord}</dd></Fragment>)}</dl>
          <p className={css.text}>{k.alignment.text}</p>
        </Card>
        <Card title={t('karma.direction')} pill={`${k.direction.aligned}/3`} tone={k.direction.aligned === 3 ? css.sPass : k.direction.aligned === 2 ? css.sWarn : css.sFail}>
          <Findings items={k.direction.pairs} />
          <p className={css.text}>{k.direction.text}</p>
        </Card>
      </div>
      <div className={css.grid2}>
        <Card title={t('karma.chain')}>
          <p className={css.text}>{k.chain.steps.join(' → ')}</p>
          <p className={css.small}>{k.chain.text}</p>
        </Card>
        <Card title={t('karma.themes')}>
          <List items={k.themes} />
          <h4 className={css.subTitle}>{t('karma.badhaka')}</h4>
          <p className={css.small}>{k.badhaka.text}</p>
        </Card>
      </div>
      <h2 className={css.groupTitle}>{t('karma.d10')}</h2>
      <div className={css.grid2}>
        <Card title={t('karma.d10Verdict')} tone={d.verdict === 'both-strong' || d.verdict === 'd10-strong' ? css.sPass : d.verdict === 'both-weak' ? css.sFail : css.sWarn} pill={t(`karma.verdict.${d.verdict}`)}>
          <p className={css.text}>{d.verdictText}</p>
          <dl className={css.dl}>
            <dt>{t('karma.d10Lagna')}</dt><dd>{d.lagna} — {d.lagnaStyle}</dd>
            <dt>{t('karma.d10LagnaLord')}</dt><dd>{d.lagnaLord}</dd>
            <dt>{t('karma.d10Tenth')}</dt><dd>{d.tenth}{d.tenthOccupants.length ? ` · ${d.tenthOccupants.join(', ')}` : ''}</dd>
            <dt>{t('karma.d1TenLord')}</dt><dd>{d.d1TenthLordInD10}</dd>
          </dl>
        </Card>
        <Card title={t('karma.d10Authority')}>
          <p className={css.text}>{d.sun}</p>
          <Findings items={d.specialists} />
          <p className={css.small}>{d.bridge}</p>
        </Card>
      </div>
      <Findings items={d.findings} />
      <h2 className={css.groupTitle}>{t('karma.functional')}</h2>
      <Card title={t('karma.conflict')}><p className={css.text}>{f.conflict}</p></Card>
      <div className={css.grid2}>
        {f.duals.map((x) => (
          <Card key={x.planet} title={x.planet} pill={t('karma.first', { h: x.first })}>
            {x.houses.map((h) => <p key={h.house} className={css.text}><strong>{t('karma.houseScore', { h: h.house, s: h.score })}</strong> {h.why.join(', ')}</p>)}
            <p className={css.small}>{x.text}</p>
          </Card>
        ))}
      </div>
      <List items={f.notes} />
      <h2 className={css.groupTitle}>{t('karma.flow')}</h2>
      <Checks items={lab.flow} />
      <h2 className={css.groupTitle}>{t('karma.dharma')}</h2>
      <p className={css.intro}>{t('karma.dharmaHint')}</p>
      <Checks items={lab.dharma} />
      <h2 className={css.groupTitle}>{t('karma.family')}</h2>
      <Checks items={lab.family} />
    </div>
  )
}

// ── Medical ──

export function Medical({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const m = lab.medical
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('medical.intro')}</p>
      <div className={css.grid2}>
        <Card title={t('medical.line')} tone={m.level === 'clear' ? css.sPass : m.level === 'possible' ? css.sWarn : css.sInfo} pill={t(`medical.level.${m.level}`)}>
          <Meter label={t('medical.score')} value={Math.min(10, m.score)} />
          <p className={css.text}>{m.text}</p>
          <List items={m.reasons} />
        </Card>
        <Card title={t('medical.branches')}>
          <Findings items={m.branches} />
          {m.nakshatra.length > 0 && <><h4 className={css.subTitle}>{t('medical.nakshatra')}</h4><List items={m.nakshatra} /></>}
        </Card>
      </div>
      {m.roles.length > 0 && (
        <Card title={t('medical.roles')}>
          <ul className={css.list}>{m.roles.map((r) => <li key={r.planet}><strong>{r.planet}</strong> — {r.role}</li>)}</ul>
        </Card>
      )}
      <h2 className={css.groupTitle}>{t('medical.combos')}</h2>
      <ComboCards items={m.combos} />
    </div>
  )
}

// ── Timing ──

export function Timing({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
  const m = lab.moment
  return (
    <div className={css.stack}>
      <div className={css.grid2}>
        <Card title={t('timing.now', { date: m.date })} tone={m.collapse ? css.sFail : PHASE[m.phase]} pill={t(`phase.${m.phase}`)}>
          <ul className={css.list}>
            {m.periods.map((p) => <li key={p.level}><strong>{p.level}:</strong> {p.lord} <span className={cn(css.pill, PHASE[p.phase])}>{t(`phase.${p.phase}`)}</span><div className={css.muted}>{p.start} → {p.end} · {p.themes}</div></li>)}
          </ul>
          <p className={css.text}>{m.text}</p>
        </Card>
        <Card title={t('timing.triggers')}>
          {m.triggers.length ? <List items={m.triggers} /> : <p className={css.muted}>{t('timing.noTriggers')}</p>}
          <p className={css.small}>{t('timing.triggersHint')}</p>
        </Card>
      </div>
      <Card title={t('timing.transits')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('timing.planet')}</th><th>{t('timing.sign')}</th><th>{t('timing.fromLagna')}</th><th>{t('timing.fromMoon')}</th><th>{t('timing.notes')}</th></tr></thead>
            <tbody>
              {m.transits.map((x) => (
                <tr key={x.id}>
                  <td><span className={cn(css.dot, TONE[x.tone])} aria-hidden />{x.name}</td>
                  <td className={css.nowrap}>{x.signName} {x.degree}°</td>
                  <td>{x.fromLagna}</td><td>{x.fromMoon}</td>
                  <td>{x.notes.join('; ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <h2 className={css.groupTitle}>{t('timing.stages')}</h2>
      <Checks items={lab.stages} />
      <h2 className={css.groupTitle}>{t('timing.turns')}</h2>
      <Checks items={lab.turns} />
      {lab.loops.length > 0 && <Card title={t('timing.loops')} tone={css.sWarn}><List items={lab.loops} /></Card>}
      <Card title={t('timing.timeline')}>
        <p className={css.small}>{t('timing.timelineHint')}</p>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('timing.period')}</th><th>{t('timing.dates')}</th><th>{t('timing.phase')}</th><th>{t('timing.why')}</th></tr></thead>
            <tbody>
              {lab.timeline.map((r) => (
                <tr key={`${r.mdId}-${r.adId}-${r.start}`} className={cn(r.current && css.rowOn)}>
                  <td className={css.nowrap}>{r.md} / {r.ad}</td>
                  <td className={css.nowrap}>{r.start} → {r.end}</td>
                  <td>
                    <span className={cn(css.pill, PHASE[r.phase])}>{t(`phase.${r.phase}`)}</span>
                    {r.collapse && <span className={cn(css.pill, css.sFail)}>{t('timing.collapse')}</span>}
                  </td>
                  <td>{r.reasons.join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

// ── Notes ──

export function Notes({ lab }: { lab: ProfessionLabResponse }) {
  const t = useTranslations('professionLab')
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
