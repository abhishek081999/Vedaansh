'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/medicalLab/MedicalLabPage.tsx
//  /medical-lab — Advanced Medical Astrology lab for power users and
//  admins. The role is checked here for the UI and again on the server
//  (MongoDB) before anything is sent.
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
import type { Level, MedicalLabResponse, NoteBlock, NoteSection, RuleGroup, RuleHit, Severity, SystemId } from '@/lib/engine/medicalLab'
import { useMedicalLab } from '@/features/medicalLab/queries'
import css from './MedicalLabPage.module.css'

type Tab = 'overview' | 'charts' | 'planets' | 'body' | 'yogas' | 'karma' | 'special' | 'timing' | 'ayurveda' | 'notes'
const TABS: Tab[] = ['overview', 'charts', 'planets', 'body', 'yogas', 'karma', 'special', 'timing', 'ayurveda', 'notes']
const GROUPS: RuleGroup[] = ['vitality', 'brain', 'senses', 'chest', 'abdomen', 'pelvis', 'frame', 'skin', 'serious']

const LEVEL_CLASS: Record<Level, string> = { high: css.sFail!, watch: css.sWarn!, low: css.sPass! }
const SEVERITY_CLASS: Record<Severity, string> = { none: css.sPass!, mild: css.sInfo!, moderate: css.sWarn!, severe: css.sFail!, critical: css.sFail! }
const RECOVERY_CLASS = { good: css.sPass!, partial: css.sWarn!, hard: css.sFail! } as const
const ruleClass = (r: RuleHit) => (r.tone === 'protect' ? css.sPass! : r.weight === 3 ? css.sFail! : r.weight === 2 ? css.sWarn! : css.sInfo!)

export default function MedicalLabPage() {
  const t = useTranslations('medicalLab')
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
  const t = useTranslations('medicalLab')
  const { chart } = useChart()
  const { lang } = useLang()
  const [asOf, setAsOf] = useState('')
  const [tab, setTab] = useState<Tab>('overview')
  const [system, setSystem] = useState<SystemId | null>(null)
  const query = useMedicalLab(chart, lang, asOf || null, true)
  const data = query.data

  return (
    <div className={cn(css.root, 'fade-up')}>
      <header className={css.header}>
        <div className={css.eyebrow}>{t('page.eyebrow')}</div>
        <h1 className={css.title}>{t('page.title')}</h1>
        <p className={css.subtitle}>{t('page.subtitle')}</p>
        {chart && <div className={css.meta}>{t('page.chartFor', { name: chart.meta.name })} · {chart.meta.birthDate} {chart.meta.birthTime.slice(0, 5)} · {chart.meta.birthPlace}</div>}
      </header>

      <div className={cn(css.card, css.sWarn, css.toned)} role="note">
        <p className={css.text}><strong>{t('page.disclaimerTitle')}</strong> {t('page.disclaimer')}</p>
      </div>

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

          {tab === 'overview' && <Overview lab={data} onSystem={(id) => { setSystem(id); setTab('body') }} />}
          {tab === 'charts' && <Charts lab={data} />}
          {tab === 'planets' && <Planets lab={data} />}
          {tab === 'body' && <Body lab={data} system={system} onSystem={setSystem} />}
          {tab === 'yogas' && <Yogas lab={data} />}
          {tab === 'karma' && <Karma lab={data} />}
          {tab === 'special' && <Special lab={data} />}
          {tab === 'timing' && <Timing lab={data} />}
          {tab === 'ayurveda' && <Ayurveda lab={data} />}
          {tab === 'notes' && <Notes lab={data} />}
        </div>
      )}
    </div>
  )
}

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

// ── Overview ──

export function Overview({ lab, onSystem }: { lab: MedicalLabResponse; onSystem?: (id: SystemId) => void }) {
  const t = useTranslations('medicalLab')
  const o = lab.overview
  const m = lab.moment
  return (
    <div className={css.stack}>
      <div className={css.grid3}>
        <Card title={t('overview.resistance')} tone={LEVEL_CLASS[o.vitality]} pill={t(`level.vitality.${o.vitality}`)}>
          <div className={css.meter} aria-label={t('overview.resistance')} role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={o.resistance}>
            <span style={{ width: `${o.resistance * 10}%` }} />
          </div>
          <p className={css.small}>{t('overview.resistanceScore', { n: o.resistance })}</p>
          <p className={css.text}>{o.vitalityText}</p>
        </Card>
        <Card title={t('overview.keyPoints')}>
          <dl className={css.dl}>
            <dt>{t('overview.lagna')}</dt><dd>{o.lagna}</dd>
            <dt>{t('overview.moon')}</dt><dd>{o.moon}</dd>
            <dt>{t('overview.sixthLord')}</dt><dd>{o.sixthLord}</dd>
            <dt>{t('overview.eighthLord')}</dt><dd>{o.eighthLord}</dd>
          </dl>
        </Card>
        <Card title={t('overview.now', { date: m.date })} tone={LEVEL_CLASS[m.verdict]} pill={t(`level.period.${m.verdict}`)}>
          <ul className={css.list}>
            {m.periods.map((p) => <li key={p.level}><strong>{p.level}:</strong> {p.lord} <span className={css.muted}>({p.start} → {p.end})</span></li>)}
          </ul>
          <p className={css.text}>{m.verdictText}</p>
          {m.saturn && <p className={css.small}>{m.saturn}</p>}
        </Card>
      </div>
      <Card title={t('overview.reading')}>
        <List items={o.headline} />
      </Card>
      <div className={css.grid2}>
        <Card title={t('overview.focus')}>
          {o.focus.length === 0 ? <p className={css.muted}>{t('overview.noFocus')}</p> : (
            <div className={css.chips}>
              {o.focus.map((f) => (
                <button key={f.id} type="button" className={cn(css.chip, LEVEL_CLASS[f.level], css.chipTone)} onClick={() => onSystem?.(f.id)}>
                  {f.name} · {t(`level.system.${f.level}`)}
                </button>
              ))}
            </div>
          )}
          <p className={css.small}>{t('overview.focusHint')}</p>
        </Card>
        <Card title={t('overview.protections')} tone={css.sPass}>
          {o.protections.length ? <List items={o.protections} /> : <p className={css.muted}>{t('overview.noProtections')}</p>}
          <p className={css.small}>{t('overview.rulesChecked', { n: lab.ruleTotals.checked, risk: lab.ruleTotals.risk, protect: lab.ruleTotals.protect })}</p>
        </Card>
      </div>
      <div className={css.grid2}>
        {lab.karma.filter((k) => k.id === 'moon' || k.id === 'lagna').map((k) => (
          <Card key={k.id} title={`${k.label}: ${k.nakshatra}`} pill={k.mukhaName}>
            <p className={css.small}>{k.meaning}</p>
            <p className={css.text}>{t('karma.deity')}: {k.deity}{k.deityKarma ? ` — ${k.deityKarma}` : ''}</p>
            <p className={css.text}>{t('karma.body')}: {[...k.external, ...k.internal].slice(0, 6).join(', ')}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}

// ── Charts ──

export function Charts({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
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

// ── Planets ──

export function Planets({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('planets.intro')}</p>
      <div className={cn(css.card, css.tableWrap)}>
        <table className={css.table}>
          <thead>
            <tr>
              <th>{t('planets.planet')}</th><th>{t('planets.place')}</th><th>{t('planets.nakshatra')}</th><th>{t('planets.dignity')}</th>
              <th>{t('planets.affliction')}</th><th>{t('planets.roles')}</th><th>D3</th><th>D9</th><th>D6</th><th>D27</th><th>D30</th>
            </tr>
          </thead>
          <tbody>
            {lab.planets.map((p) => (
              <tr key={p.id}>
                <td className={css.nowrap}><strong>{p.name}</strong>{p.retro && <span className={css.flag}>{t('planets.retro')}</span>}{p.combust && <span className={css.flag}>{t('planets.combust')}</span>}</td>
                <td className={css.nowrap}>{p.signName} {p.degree}° · {t('planets.house', { h: p.house })}</td>
                <td>{p.nakshatra} ({p.pada}) · <span className={css.muted}>{p.mukhaName}</span></td>
                <td>{p.dignity}{p.ratio != null && <div className={css.muted}>{t('planets.ratio', { r: p.ratio })}</div>}</td>
                <td><span className={cn(css.pill, p.affliction >= 3 ? css.sFail : p.affliction >= 1.5 ? css.sWarn : css.sPass)}>{p.affliction}</span></td>
                <td>{p.roles.join(' · ') || '—'}</td>
                <td>{p.vargas.D3}</td><td>{p.vargas.D9}</td><td>{p.vargas.D6}</td><td>{p.vargas.D27}</td><td>{p.vargas.D30}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={css.grid2}>
        {lab.planets.map((p) => (
          <details key={p.id} className={cn(css.card, p.strength === 'weak' ? css.sFail : p.strength === 'strong' ? css.sPass : css.sInfo, css.toned)}>
            <summary className={css.summary}>
              <strong>{p.name}</strong> · {p.signName} · {t('planets.house', { h: p.house })}
              <span className={css.pill}>{t(`planets.strength.${p.strength}`)}</span>
              {p.gandanta && <span className={css.pill}>{t('planets.gandanta')}</span>}
              {p.mrityu && <span className={css.pill}>{t('planets.mrityu')}</span>}
            </summary>
            <h4 className={css.subTitle}>{t('planets.karaka')}</h4>
            <p className={css.text}>{p.karakaBody}</p>
            <p className={css.small}>{p.karakaLogic}</p>
            <h4 className={css.subTitle}>{t('planets.where')}</h4>
            <p className={css.text}>{t('planets.houseBody', { h: p.house, body: p.houseBody })}</p>
            <p className={css.text}>{t('planets.signBody', { sign: p.signName, body: p.signBody })}</p>
            {p.rules.length > 0 && <p className={css.small}>{t('planets.rulesHouses', { h: p.rules.join(', ') })}</p>}
            {p.reasons.length > 0 && <><h4 className={css.subTitle}>{t('planets.afflictedBy')}</h4><List items={p.reasons} /></>}
            {p.relief.length > 0 && <><h4 className={css.subTitle}>{t('planets.relief')}</h4><List items={p.relief} /></>}
          </details>
        ))}
      </div>
    </div>
  )
}

// ── Body map ──

export function Body({ lab, system, onSystem }: { lab: MedicalLabResponse; system: SystemId | null; onSystem: (id: SystemId | null) => void }) {
  const t = useTranslations('medicalLab')
  const d1 = lab.view.charts.find((c) => c.id === 'D1')
  const chosen = system ? lab.systems.find((s) => s.id === system) ?? null : null
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('body.intro')}</p>
      <div className={css.grid2}>
        {d1 && (
          <div className={css.card}>
            <h3 className={css.cardTitle}><span className={css.pill}>D1</span>{chosen ? chosen.name : t('body.pick')}</h3>
            <p className={css.small}>{chosen ? t('body.highlight', { h: chosen.houses.join(', ') }) : t('body.pickHint')}</p>
            <div className={css.chartBox}>
              <ChakraSelector ascRashi={d1.asc} grahas={d1.grahas} vargaName="D1" moonNakIndex={lab.view.moonNak} defaultStyle="north" size={300} highlightHouses={chosen?.houses ?? []} />
            </div>
          </div>
        )}
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('body.systems')}</h3>
          <div className={css.chips} role="radiogroup" aria-label={t('body.systems')}>
            {lab.systems.map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={system === s.id}
                className={cn(css.chip, LEVEL_CLASS[s.level], css.chipTone, system === s.id && css.chipOn)} onClick={() => onSystem(system === s.id ? null : s.id)}>
                {s.name} · {s.score}
              </button>
            ))}
          </div>
          <p className={css.small}>{t('body.scoreHint')}</p>
        </div>
      </div>
      {chosen && <SystemCard s={chosen} open />}
      <div className={css.stack}>
        {lab.systems.filter((s) => s.id !== system).map((s) => <SystemCard key={s.id} s={s} />)}
      </div>
      <Card title={t('body.houses')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('body.house')}</th><th>{t('body.sign')}</th><th>{t('body.bodyCol')}</th><th>{t('body.occupants')}</th><th>{t('body.lord')}</th><th>{t('body.score')}</th><th>{t('body.why')}</th></tr></thead>
            <tbody>
              {lab.houses.map((h) => (
                <tr key={h.house}>
                  <td>{h.house}</td>
                  <td className={css.nowrap}>{h.signName}<div className={css.muted}>{h.nakshatra}</div></td>
                  <td>{h.body}<div className={css.muted}>{h.role}</div></td>
                  <td>{h.occupants.join(', ') || '—'}</td>
                  <td className={css.nowrap}>{h.lord} → {h.lordHouse}</td>
                  <td><span className={cn(css.pill, h.score >= 2.5 ? css.sFail : h.score >= 1.5 ? css.sWarn : css.sPass)}>{h.score}</span></td>
                  <td>{[...h.reasons, ...h.dusthanaLink].join('; ') || '—'}{h.relief.length > 0 && <div className={css.good}>{h.relief.join('; ')}</div>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

function SystemCard({ s, open = false }: { s: MedicalLabResponse['systems'][number]; open?: boolean }) {
  const t = useTranslations('medicalLab')
  return (
    <details className={cn(css.card, LEVEL_CLASS[s.level], css.toned)} open={open || s.level === 'high'}>
      <summary className={css.summary}>
        <strong>{s.name}</strong>
        <span className={css.pill}>{t(`level.system.${s.level}`)} · {s.score}</span>
        {s.active && <span className={css.pill}>{t('body.activeNow')}</span>}
        {s.treatment && <span className={cn(css.pill, css.sPass)}>{t('body.treatment')}</span>}
        <span className={cn(css.pill, SEVERITY_CLASS[s.severity.level])}>{t(`body.severity.${s.severity.level}`)}</span>
        <span className={cn(css.pill, RECOVERY_CLASS[s.recovery.outlook])}>{t(`body.recovery.${s.recovery.outlook}`)}</span>
      </summary>
      <p className={css.small}>{t('body.housesKarakas', { h: s.houses.join(', '), k: s.karakas.join(', ') })}</p>
      <p className={css.text}>{t('body.diseases')}: {s.diseases}</p>
      <p className={css.small}>{s.logic}</p>
      {s.reasons.length > 0 && <><h4 className={css.subTitle}>{t('body.reasons')}</h4><List items={s.reasons} /></>}
      {s.rules.length > 0 && <><h4 className={css.subTitle}>{t('body.yogas')}</h4><List items={s.rules} /></>}
      {s.protection.length > 0 && <><h4 className={css.subTitle}>{t('body.protection')}</h4><List items={s.protection} /></>}
      {s.perspective.length > 0 && <><h4 className={css.subTitle}>{t('body.perspective')}</h4><List items={s.perspective} /></>}
      <h4 className={css.subTitle}>{t('body.ladder')}</h4>
      <ul className={css.list}>
        {s.severity.steps.map((st) => (
          <li key={st.rung} className={st.met ? undefined : css.muted}>
            <strong>{st.met ? '✓' : '·'} {t(`body.severity.${st.rung}`)}</strong> — {st.text}
          </li>
        ))}
      </ul>
      {s.severity.shifts.length > 0 && <List items={s.severity.shifts} />}
      <h4 className={css.subTitle}>{t('body.vargas', { n: s.vargaConfirm.confirmed, total: s.vargaConfirm.total })}</h4>
      <ul className={css.list}>
        {s.vargaConfirm.checks.map((v) => (
          <li key={v.varga}>
            <strong>{v.varga}</strong> ({v.role}): {v.confirmed ? t('body.vargaYes') : t('body.vargaNo')}
            {v.evidence.length > 0 && <span className={css.muted}> — {v.evidence.join('; ')}</span>}
          </li>
        ))}
      </ul>
      <h4 className={css.subTitle}>{t('body.recoveryTitle')}</h4>
      <p className={css.text}>{s.recovery.text}</p>
      {s.recovery.for.length > 0 && <p className={css.small}><strong>{t('body.recoveryFor')}:</strong> {s.recovery.for.join('; ')}</p>}
      {s.recovery.against.length > 0 && <p className={css.small}><strong>{t('body.recoveryAgainst')}:</strong> {s.recovery.against.join('; ')}</p>}
    </details>
  )
}

// ── Classical combinations ──

export function Yogas({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
  const [only, setOnly] = useState<RuleGroup | 'all'>('all')
  const groups = GROUPS.filter((g) => lab.rules.some((r) => r.group === g))
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('yogas.intro', { n: lab.ruleTotals.checked, hit: lab.rules.length })}</p>
      <div className={css.chips} role="radiogroup" aria-label={t('yogas.filter')}>
        <button type="button" role="radio" aria-checked={only === 'all'} className={cn(css.chip, only === 'all' && css.chipOn)} onClick={() => setOnly('all')}>{t('yogas.all')}</button>
        {groups.map((g) => (
          <button key={g} type="button" role="radio" aria-checked={only === g} className={cn(css.chip, only === g && css.chipOn)} onClick={() => setOnly(g)}>
            {t(`groups.${g}`)} · {lab.rules.filter((r) => r.group === g).length}
          </button>
        ))}
      </div>
      {lab.rules.length === 0 && <p className={css.muted}>{t('yogas.none')}</p>}
      {groups.filter((g) => only === 'all' || only === g).map((g) => (
        <section key={g} className={css.stack}>
          <h3 className={css.groupTitle}>{t(`groups.${g}`)}</h3>
          <div className={css.grid2}>
            {lab.rules.filter((r) => r.group === g).map((r) => (
              <div key={r.id} className={cn(css.card, ruleClass(r), css.toned)}>
                <h3 className={css.cardTitle}>
                  {r.name}
                  <span className={css.pill}>{r.tone === 'protect' ? t('yogas.protect') : t(`yogas.weight.${r.weight}`)}</span>
                  {r.literal && <span className={css.pill}>{t('yogas.literal')}</span>}
                </h3>
                <p className={css.small}>{r.logic}</p>
                <h4 className={css.subTitle}>{t('yogas.evidence')}</h4>
                <List items={r.evidence} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className={css.small}>{t('yogas.footer')}</p>
    </div>
  )
}

// ── Karma nakshatras and mukha ──

export function Karma({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
  const mk = lab.mukha
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('karma.intro')}</p>
      <div className={css.grid2}>
        {lab.karma.map((k) => (
          <div key={k.id} className={css.card}>
            <h3 className={css.cardTitle}>{k.label}: {k.nakshatra}<span className={css.pill}>{k.mukhaName}</span><span className={css.pill}>{k.dosha}</span></h3>
            <p className={css.small}>{k.meaning} · {t('karma.lord')}: {k.lord}</p>
            <p className={css.text}><strong>{t('karma.deity')}:</strong> {k.deity}{k.deityKarma ? ` — ${k.deityKarma}` : ''}</p>
            <p className={css.text}><strong>{t('karma.external')}:</strong> {k.external.join(', ')}</p>
            <p className={css.text}><strong>{t('karma.internal')}:</strong> {k.internal.join(', ')}</p>
            {k.glands.length > 0 && <p className={css.text}><strong>{t('karma.glands')}:</strong> {k.glands.join(', ')}</p>}
            <p className={css.text}><strong>{t('karma.diseases')}:</strong> {k.diseases.join(', ')}</p>
            <p className={css.text}><strong>{t('karma.nature')}:</strong> {k.diseaseNature}</p>
            {k.trigger && <p className={css.text}><strong>{t('karma.trigger')}:</strong> {k.trigger}</p>}
            <p className={css.text}><strong>{t('karma.healing')}:</strong> {k.karmicHealing}</p>
            <p className={css.small}>{t('karma.zone')}: {k.zone}</p>
          </div>
        ))}
      </div>
      <Card title={t('karma.mukhaTitle')}>
        <p className={css.text}>{mk.sunNote}</p>
        <p className={css.small}>{t('karma.mukhaCounts', { up: mk.counts.upper, mid: mk.counts.middle, low: mk.counts.lower })} · {t('karma.mukhaDominant', { zone: t(`karma.zones.${mk.dominant}`) })}</p>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('planets.planet')}</th><th>{t('planets.nakshatra')}</th><th>{t('karma.mukha')}</th><th>{t('karma.zone')}</th></tr></thead>
            <tbody>
              {mk.planets.map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.nakshatra}</td><td>{p.mukhaName}</td><td>{p.zoneName}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p className={css.small}>{t('karma.mukhaHint')}</p>
      </Card>
    </div>
  )
}

// ── Special points ──

export function Special({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
  const b = lab.balarishta
  const g = lab.gulika
  const balTone = b.verdict === 'present' ? css.sFail : b.verdict === 'partial' ? css.sWarn : b.verdict === 'cancelled' ? css.sInfo : css.sPass
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('special.intro')}</p>
      <div className={css.grid2}>
        {lab.special.map((p) => (
          <div key={p.id} className={cn(css.card, p.primary ? css.sWarn : css.sInfo, css.toned)}>
            <h3 className={css.cardTitle}>{p.label}{p.primary && <span className={css.pill}>{t('special.primary')}</span>}</h3>
            <dl className={css.dl}>
              <dt>{t('special.sign')}</dt><dd>{p.signName} · {t('planets.house', { h: p.house })}</dd>
              <dt>{t('special.lord')}</dt><dd>{p.lordName} · {t('planets.house', { h: p.lordHouse })}{p.lordAfflicted ? ` · ${t('special.afflicted')}` : ''}</dd>
              <dt>{t('special.occupants')}</dt><dd>{p.occupants.join(', ') || '—'}</dd>
              <dt>{t('special.vargaOccupants')}</dt><dd>{p.vargaOccupants.join(', ') || '—'}</dd>
              {p.part && <><dt>{t('special.part')}</dt><dd>{p.part}</dd></>}
              {p.type && <><dt>{t('special.type')}</dt><dd>{p.type}</dd></>}
            </dl>
            <p className={css.small}>{p.note}</p>
          </div>
        ))}
      </div>
      <div className={css.grid2}>
        <Card title={t('special.critical')}>
          {lab.critical.length === 0 ? <p className={css.muted}>{t('special.noCritical')}</p> : (
            <ul className={css.list}>
              {lab.critical.map((d) => <li key={`${d.id}-${d.kind}`}><strong>{d.name}</strong> {d.sign} {d.degree}° — {d.note}</li>)}
            </ul>
          )}
        </Card>
        <Card title={t('special.gulika')}>
          {g ? (
            <>
              <p className={css.text}>{g.sign} {g.degree}° · {t('planets.house', { h: g.house })} · {g.nakshatra} · {t('special.lord')}: {g.lord}</p>
              {g.with.length > 0 && <p className={css.small}>{t('special.gulikaWith', { p: g.with.join(', ') })}</p>}
              <p className={css.text}>{g.note}</p>
            </>
          ) : <p className={css.muted}>{t('special.noGulika')}</p>}
        </Card>
      </div>
      <Card title={t('special.balarishta')} tone={balTone} pill={t(`special.verdict.${b.verdict}`)}>
        <p className={css.text}>{b.verdictText}</p>
        {b.phase && <p className={css.text}><strong>{t('special.age', { age: b.phase.age })}</strong> {b.phase.text}</p>}
        {b.yogas.length > 0 && (
          <>
            <h4 className={css.subTitle}>{t('special.yogas')}</h4>
            <ul className={css.list}>{b.yogas.map((y) => <li key={y.id}><strong>{y.name}</strong> — {y.logic} <span className={css.muted}>({y.evidence.join(', ')})</span></li>)}</ul>
          </>
        )}
        {b.cancellations.length > 0 && (
          <>
            <h4 className={css.subTitle}>{t('special.cancellations')}</h4>
            <ul className={css.list}>{b.cancellations.map((x) => <li key={x.id}><strong>{x.name}</strong> <span className={css.muted}>({x.evidence})</span></li>)}</ul>
          </>
        )}
      </Card>
    </div>
  )
}

// ── Timing ──

export function Timing({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
  const m = lab.moment
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('timing.intro')}</p>
      <Card title={t('timing.moment', { date: m.date })} tone={LEVEL_CLASS[m.verdict]} pill={t(`level.period.${m.verdict}`)}>
        <p className={css.text}>{m.verdictText}</p>
        <div className={css.grid3}>
          {m.periods.map((p) => (
            <div key={p.level} className={css.inner}>
              <h4 className={css.subTitle}>{p.level}: {p.lord} <span className={css.muted}>· {p.score}</span></h4>
              <p className={css.small}>{p.start} → {p.end}</p>
              <List items={p.reasons} />
            </div>
          ))}
        </div>
        <dl className={cn(css.dl, css.gapTop)}>
          {m.saturn && <><dt>{t('timing.saturn')}</dt><dd>{m.saturn}</dd></>}
          <dt>{t('timing.tithi')}</dt><dd>{m.tithi.name} — {m.tithi.note}</dd>
          {m.tithiLord && <><dt>{t('timing.tithiLord')}</dt><dd>{m.tithiLord.note}</dd></>}
          {m.yogini && <><dt>{t('timing.yogini')}</dt><dd>{m.yogini}</dd></>}
          {m.chara && <><dt>{t('timing.chara')}</dt><dd>{m.chara}</dd></>}
        </dl>
        {m.hits.length > 0 && <><h4 className={css.subTitle}>{t('timing.hits')}</h4><List items={m.hits} /></>}
      </Card>
      <Card title={t('timing.transits')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('planets.planet')}</th><th>{t('timing.position')}</th><th>{t('timing.fromLagna')}</th><th>{t('timing.fromMoon')}</th><th>{t('timing.notes')}</th></tr></thead>
            <tbody>
              {m.transits.map((x) => (
                <tr key={x.id}>
                  <td className={css.nowrap}><span className={cn(css.dot, x.tone === 'warn' ? css.sWarn : x.tone === 'good' ? css.sPass : css.sInfo)} />{x.name}{x.retro && <span className={css.flag}>{t('planets.retro')}</span>}</td>
                  <td className={css.nowrap}>{x.signName} {x.degree}° · {x.nakshatra}</td>
                  <td>{x.fromLagna}</td><td>{x.fromMoon}</td>
                  <td>{x.notes.join('; ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={t('timing.timeline')}>
        <p className={css.small}>{t('timing.timelineHint')}</p>
        <div className={css.stack}>
          {lab.timeline.map((r) => (
            <details key={r.start} className={cn(css.card, css.inner, LEVEL_CLASS[r.level], css.toned)} open={r.current}>
              <summary className={css.summary}>
                <strong>{r.md} / {r.ad}</strong> <span className={css.muted}>{r.start} → {r.end}</span>
                <span className={css.pill}>{t(`level.period.${r.level}`)} · {r.score}</span>
                {r.current && <span className={css.pill}>{t('timing.current')}</span>}
              </summary>
              <List items={r.reasons} />
              {r.systems.length > 0 && <p className={css.small}>{t('timing.systems', { s: r.systems.map((id) => lab.systems.find((s) => s.id === id)?.name ?? id).join(', ') })}</p>}
            </details>
          ))}
        </div>
      </Card>
    </div>
  )
}

// ── Ayurveda and chakras ──

export function Ayurveda({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
  const d = lab.dosha
  const bars = (o: { vata: number; pitta: number; kapha: number }) => (['vata', 'pitta', 'kapha'] as const).map((k) => (
    <div key={k} className={css.barRow}>
      <span>{t(`ayur.${k}`)}</span>
      <div className={css.meter}><span style={{ width: `${o[k]}%` }} /></div>
      <span className={css.muted}>{o[k]}%</span>
    </div>
  ))
  return (
    <div className={css.stack}>
      <p className={css.intro}>{d.text}</p>
      <div className={css.grid2}>
        <Card title={t('ayur.prakriti')} pill={t(`ayur.${d.dominant}`)}>{bars(d.prakriti)}<p className={css.small}>{t('ayur.prakritiHint')}</p></Card>
        <Card title={t('ayur.imbalance')} tone={css.sWarn} pill={t(`ayur.${d.aggravated}`)}>{bars(d.imbalance)}<p className={css.small}>{t('ayur.imbalanceHint')}</p></Card>
      </div>
      <Card title={t('ayur.chakras')}>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('ayur.chakra')}</th><th>{t('ayur.place')}</th><th>{t('ayur.planets')}</th><th>{t('ayur.state')}</th><th>{t('ayur.effect')}</th></tr></thead>
            <tbody>
              {lab.chakras.map((k) => (
                <tr key={k.id}>
                  <td><strong>{k.name}</strong></td><td>{k.place}</td><td>{k.planets.join(', ')}</td>
                  <td><span className={cn(css.pill, k.state === 'blocked' ? css.sFail : k.state === 'mixed' ? css.sWarn : css.sPass)}>{t(`ayur.states.${k.state}`)} · {k.score}</span></td>
                  <td>{k.effect}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.small}>{t('ayur.chakraHint')}</p>
      </Card>
      <div className={css.grid2}>
        <Card title={t('notes.ayurveda')}><List items={lab.notes.ayurveda} /></Card>
        <Card title={t('notes.lifestyle')}><List items={lab.notes.lifestyle} /></Card>
      </div>
    </div>
  )
}

// ── Notes ──

export function Notes({ lab }: { lab: MedicalLabResponse }) {
  const t = useTranslations('medicalLab')
  const [open, setOpen] = useState<string>('all')
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const sections = lab.library
    .filter((s) => query || open === 'all' || s.id === open)
    .map((s) => (query ? filterSection(s, query) : s))
    .filter((s): s is NoteSection => !!s)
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
function filterSection(s: NoteSection, q: string): NoteSection | null {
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
              <thead><tr>{b.head.map((x) => <th key={x}>{x}</th>)}</tr></thead>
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
