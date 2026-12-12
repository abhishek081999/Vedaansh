'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/remedies/RemedyWorkbenchPage.tsx
//  /remedies — Remedy Workbench for power users and admins.
//  The role is checked here for the UI and again on the server
//  (MongoDB) before any of the framework is sent.
// ─────────────────────────────────────────────────────────────

import { Fragment, useState, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { formatInTimeZone } from 'date-fns-tz'
import { useChart } from '@/components/providers/ChartProvider'
import { ChartRequiredPrompt } from '@/components/ui/ChartRequiredPrompt'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { useLang } from '@/i18n/useLang'
import { canSeeStudyTools } from '@/lib/security/roles'
import { cn } from '@/lib/ui/cn'
import type { AksharaStatus, DoshaLevel, GateStatus, GemRelation, GemStatus, MantraDay, ProblemAreaId, RemedyFocus, RemedyWorkbench, VerdictId, WorkbenchTarget } from '@/lib/engine/remedyWorkbench'
import { useRemedyWorkbench, type PrashnaChoice } from '@/features/remedies/queries'
import css from './RemedyWorkbenchPage.module.css'

const FOCUSES: RemedyFocus[] = ['general', 'health', 'marriage', 'children', 'career', 'finance', 'spiritual', 'past_karma']
type Tab = 'diagnosis' | 'deities' | 'targets' | 'mantra' | 'gems' | 'problems' | 'aries' | 'reference' | 'notes'
type PrashnaMode = 'none' | 'now' | 'custom'

const STATUS_CLASS: Record<GateStatus, string> = { pass: css.sPass!, warn: css.sWarn!, fail: css.sFail!, info: css.sInfo! }
const VERDICT_CLASS: Record<VerdictId, string> = { give: css.sPass!, balance: css.sWarn!, wait: css.sInfo!, endure: css.sWarn!, counsel: css.sFail! }
const PATRA_CLASS = { ready: css.sPass!, build: css.sWarn!, not_now: css.sFail! } as const
const GRADE_CLASS: Record<MantraDay['grade'], string> = { best: css.sPass!, good: css.sPass!, fair: css.sInfo!, avoid: css.sFail! }
const GEM_CLASS: Record<GemStatus, string> = { wear: css.sPass!, dasha: css.sWarn!, avoid: css.sFail!, node: css.sInfo! }
const REL_MARK: Record<GemRelation, string> = { friend: '✓', enemy: '✕', neutral: '·' }
const REL_CLASS: Record<GemRelation, string> = { friend: css.okText!, enemy: css.noText!, neutral: css.muted! }
const DOSHA_CLASS: Record<DoshaLevel, string> = { likely: css.sWarn!, hint: css.sInfo!, clear: css.sPass! }
const AKSHARA_CLASS: Record<AksharaStatus, string> = { own: css.sPass!, ok: css.sInfo!, dusthana: css.sFail!, enemy: css.sWarn! }

export default function RemedyWorkbenchPage() {
  const t = useTranslations('remedies')
  const { data: session, status } = useSession()
  const { chart } = useChart()

  if (status === 'loading') return <div className={css.center}><VedaanshLoader size={40} /></div>
  if (!session?.user) return <Locked title={t('page.signInTitle')} body={t('page.lockedBody')} />
  if (!canSeeStudyTools(session.user.role)) return <Locked title={t('page.lockedTitle')} body={t('page.lockedBody')} />
  if (!chart) return <ChartRequiredPrompt title={t('page.chartRequiredTitle')} description={t('page.chartRequiredDescription')} />
  return <Workbench key={`${chart.meta.birthDate}T${chart.meta.birthTime}@${chart.meta.latitude},${chart.meta.longitude}`} />
}

function Locked({ title, body }: { title: string; body: string }) {
  return (
    <div className={css.locked}>
      <h1 className={css.lockedTitle}>{title}</h1>
      <p className={css.muted}>{body}</p>
    </div>
  )
}

function Workbench() {
  const t = useTranslations('remedies')
  const { chart } = useChart()
  const { lang } = useLang()
  const [focus, setFocus] = useState<RemedyFocus>('general')
  const [mode, setMode] = useState<PrashnaMode>('none')
  const [priorRemedies, setPriorRemedies] = useState(false)
  const [moment, setMoment] = useState(() => {
    const tz = chart?.meta.timezone ?? 'UTC'
    const d = new Date()
    return { date: formatInTimeZone(d, tz, 'yyyy-MM-dd'), time: formatInTimeZone(d, tz, 'HH:mm') }
  })
  const [tab, setTab] = useState<Tab>('diagnosis')

  const prashna: PrashnaChoice = mode === 'now' ? 'now' : mode === 'custom' ? moment : null
  const query = useRemedyWorkbench(chart, lang, focus, prashna, priorRemedies, true)
  const data = query.data

  const tabs: Tab[] = ['diagnosis', 'deities', 'targets', 'mantra', 'gems', 'problems', ...(data?.aries ? (['aries'] as Tab[]) : []), 'reference', 'notes']

  return (
    <div className={cn(css.root, 'fade-up')}>
      <header className={css.header}>
        <div className={css.eyebrow}>{t('page.eyebrow')}</div>
        <h1 className={css.title}>{t('page.title')}</h1>
        <p className={css.subtitle}>{t('page.subtitle')}</p>
        {chart && <div className={css.meta}>{t('page.chartFor', { name: chart.meta.name })} · {chart.meta.birthDate} {chart.meta.birthTime.slice(0, 5)} · {chart.meta.birthPlace}</div>}
      </header>

      <section className={css.controls}>
        <div className={css.controlRow}>
          <span className={css.controlLabel}>{t('controls.focus')}</span>
          <div className={css.chips} role="radiogroup" aria-label={t('controls.focus')}>
            {FOCUSES.map((f) => (
              <button key={f} type="button" role="radio" aria-checked={focus === f} className={cn(css.chip, focus === f && css.chipOn)} onClick={() => setFocus(f)}>
                {t(`controls.focusOptions.${f}`)}
              </button>
            ))}
          </div>
        </div>
        <div className={css.controlRow}>
          <span className={css.controlLabel}>{t('controls.prashna')}</span>
          <div className={css.chips} role="radiogroup" aria-label={t('controls.prashna')}>
            {(['none', 'now', 'custom'] as PrashnaMode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className={cn(css.chip, mode === m && css.chipOn)} onClick={() => setMode(m)}>
                {t(m === 'none' ? 'controls.prashnaNone' : m === 'now' ? 'controls.prashnaNow' : 'controls.prashnaCustom')}
              </button>
            ))}
          </div>
          {mode === 'custom' && (
            <div className={css.moment}>
              <label className={css.field}>
                <span>{t('controls.date')}</span>
                <input type="date" className="input" value={moment.date} onChange={(e) => e.target.value && setMoment((m) => ({ ...m, date: e.target.value }))} />
              </label>
              <label className={css.field}>
                <span>{t('controls.time')}</span>
                <input type="time" className="input" value={moment.time} onChange={(e) => e.target.value && setMoment((m) => ({ ...m, time: e.target.value }))} />
              </label>
            </div>
          )}
          {mode !== 'none' && <p className={css.hint}>{t('controls.prashnaHint')}</p>}
        </div>
        <label className={css.toggle}>
          <input type="checkbox" checked={priorRemedies} onChange={(e) => setPriorRemedies(e.target.checked)} />
          <span>{t('controls.priorRemedies')}</span>
        </label>
      </section>

      <p className={css.disclaimer}>{t('page.disclaimer')}</p>

      {query.isError && <div className={css.error}>{t('page.error', { message: query.error instanceof Error ? query.error.message : String(query.error) })}</div>}
      {!data && query.isFetching && <div className={css.center}><VedaanshLoader size={40} message={t('page.loader')} /></div>}

      {data && (
        <div className={cn(css.body, query.isFetching && css.stale)}>
          <nav className={css.tabs} role="tablist">
            {tabs.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={cn(css.tab, tab === id && css.tabOn)} onClick={() => setTab(id)}>
                {t(`tabs.${id}`)}
              </button>
            ))}
          </nav>
          {tab === 'diagnosis' && <Diagnosis data={data} />}
          {tab === 'deities' && <Deities data={data} />}
          {tab === 'targets' && <Targets data={data} />}
          {tab === 'mantra' && <Mantra data={data} />}
          {tab === 'gems' && <Gems data={data} />}
          {tab === 'problems' && <Problems data={data} />}
          {tab === 'aries' && data.aries && <Aries data={data} />}
          {tab === 'reference' && <Reference data={data} />}
          {tab === 'notes' && <Notes data={data} />}
        </div>
      )}
    </div>
  )
}

function Pill({ status, label }: { status: GateStatus; label: string }) {
  return <span className={cn(css.pill, STATUS_CLASS[status])}>{label}</span>
}

/** Exported for __tests__/ui/remedyWorkbench.test.tsx. */
export function Diagnosis({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies')
  const { md, ad, pd, platform, nextWindow } = data.dasha
  return (
    <div className={css.stack}>
      <div className={cn(css.verdict, VERDICT_CLASS[data.verdict.id])}>
        <div className={css.verdictHead}>
          <span className={css.verdictTag}>{t('verdict.label')} · {data.focusLabel}</span>
          <span className={cn(css.pill, VERDICT_CLASS[data.verdict.id])}>{t(`verdict.${data.verdict.id}`)}</span>
        </div>
        <h2 className={css.verdictTitle}>{data.verdict.title}</h2>
        <p className={css.text}>{data.verdict.summary}</p>
      </div>

      <div className={css.grid2}>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('dasha.title')}</h3>
          <dl className={css.dl}>
            {md && <><dt>{t('dasha.md')}</dt><dd>{md.name} <span className={css.muted}>{t('dasha.until', { date: md.end })}</span></dd></>}
            {ad && <><dt>{t('dasha.ad')}</dt><dd>{ad.name} <span className={css.muted}>{t('dasha.until', { date: ad.end })}</span></dd></>}
            {pd && <><dt>{t('dasha.pd')}</dt><dd>{pd.name} <span className={css.muted}>{t('dasha.until', { date: pd.end })}</span></dd></>}
          </dl>
          {platform && <p className={css.warnLine}>{t('dasha.platform')}</p>}
          {nextWindow && (
            <p className={css.text}><strong>{t('dasha.nextWindow')}:</strong> {nextWindow.lords} {t('dasha.from', { date: nextWindow.start })} — <span className={css.muted}>{nextWindow.reason}</span></p>
          )}
        </div>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('elements.title')}</h3>
          <div className={css.elementBars}>
            {(['fire', 'earth', 'air', 'water'] as const).map((e) => (
              <div key={e} className={css.elementRow}>
                <span className={css.elementName}>{t(`elements.${e}`)}</span>
                <span className={css.elementTrack}><span className={cn(css.elementFill, css[`el_${e}`])} style={{ width: `${(data.elements.counts[e] / 10) * 100}%` }} /></span>
                <span className={css.elementNum}>{data.elements.counts[e]}</span>
              </div>
            ))}
          </div>
          <p className={css.text}>{t('elements.dominant', { element: data.elements.dominant, beej: data.elements.beej })}</p>
          <p className={css.small}>{data.elements.note}</p>
        </div>
      </div>

      <ol className={css.gates}>
        {data.gates.map((g) => (
          <li key={g.id} className={cn(css.gate, STATUS_CLASS[g.status])}>
            <div className={css.gateHead}>
              <h3 className={css.gateTitle}>{g.title}</h3>
              <Pill status={g.status} label={t(`status.${g.status}`)} />
            </div>
            <p className={css.text}>{g.summary}</p>
            {g.notes.length > 0 && <ul className={css.list}>{g.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
            {g.id === 'karma' && data.karma && (
              <>
                <ul className={css.matches}>
                  {data.karma.matches.map((m, i) => (
                    <li key={i} className={m.matched ? css.matchYes : css.matchNo}>
                      <span className={css.matchMark}>{m.matched ? t('karma.matched') : t('karma.notMatched')}</span> {m.label}
                    </li>
                  ))}
                </ul>
                <p className={css.small}>{t('karma.castAt', { time: data.karma.prashnaAt.slice(0, 16).replace('T', ' ') + ' UTC' })}</p>
              </>
            )}
          </li>
        ))}
      </ol>

      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('aditya.title')}</h3>
        <div className={css.facts}>
          <Fact k={t('aditya.natal')} v={t('aditya.value', { name: data.aditya.natal.name, month: data.aditya.natal.month, sign: data.aditya.natal.sign })} />
          {data.aditya.current && (
            <Fact k={t('aditya.current')} v={t('aditya.value', { name: data.aditya.current.name, month: data.aditya.current.month, sign: data.aditya.current.sign })} />
          )}
        </div>
        <p className={css.small}>{data.aditya.note}</p>
      </div>

      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('windows.title')}</h3>
        {data.windows.items.length > 0 && (
          <div className={css.tableWrap}>
            <table className={css.table}>
              <tbody>
                {data.windows.items.map((w, i) => (
                  <tr key={i}>
                    <th>{w.lords}{w.now && <> <span className={cn(css.pill, css.sPass)}>{t('windows.now')}</span></>}</th>
                    <td>{w.start} → {w.end}</td>
                    <td>{w.why.join(' · ')}</td>
                    <td>{w.doubleTransit === null ? '—' : w.doubleTransit ? <span className={css.okText}>{t('windows.double')}</span> : <span className={css.muted}>{t('windows.single')}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ul className={css.list}>{data.windows.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
      </div>

      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('lessons.title')}</h3>
        <ul className={css.list}>{data.lessons.map((l, i) => <li key={i}>{l}</li>)}</ul>
      </div>
    </div>
  )
}

/** Exported for __tests__/ui/remedyWorkbench.test.tsx. */
export function Deities({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('deities.intro')}</p>
      <div className={css.layers}>
        {data.deityLayers.map((l, i) => (
          <div key={l.id} className={cn(css.layer, !l.deity && css.layerEmpty)}>
            <div className={css.layerNum}>{i + 1}</div>
            <div className={css.layerBody}>
              <div className={css.layerLabel}>{l.label}</div>
              <div className={css.layerDeity}>{l.deity ?? t('deities.notFromChart')}</div>
              {l.basis && <div className={css.small}>{l.basis}</div>}
              {l.domain && <div className={css.small}><strong>{t('deities.field')}:</strong> {l.domain}</div>}
              {l.forms.length > 0 && (
                <ul className={css.forms}>
                  {l.forms.map((f, j) => (
                    <li key={j}><strong>{f.planet}</strong> — {f.form}{f.derived && <span className={css.muted}> ({t('deities.derived')})</span>}</li>
                  ))}
                </ul>
              )}
              {l.notes.length > 0 && <ul className={css.list}>{l.notes.map((n, j) => <li key={j}>{n}</li>)}</ul>}
              <p className={css.small}>{l.how}</p>
            </div>
          </div>
        ))}
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('deities.guruTitle')} · <span className={cn(css.pill, data.guru.diksha === 'supported' ? css.sPass : css.sInfo)}>{t(`deities.diksha.${data.guru.diksha}`)}</span></h3>
        <p className={css.text}>{data.guru.summary}</p>
        <ul className={css.list}>{data.guru.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        {data.guru.channels.length > 0 && (
          <>
            <h3 className={cn(css.cardTitle, css.gapTop)}>{t('deities.guruChannels')}</h3>
            <Rows rows={data.guru.channels.map((c) => [c.planet, c.how])} />
          </>
        )}
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('deities.devi')} · {t(`deities.${data.devi.paksha}`)}</h3>
        <p className={css.text}><strong>{data.devi.form}</strong></p>
        <p className={css.small}>{data.devi.note}</p>
      </div>
    </div>
  )
}

/** Exported for __tests__/ui/remedyWorkbench.test.tsx. */
export function Targets({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('targets.intro')}</p>
      {data.targets.map((p) => <TargetCard key={p.id} p={p} />)}
    </div>
  )
}

function TargetCard({ p }: { p: WorkbenchTarget }) {
  const t = useTranslations('remedies.targets')
  return (
    <article className={cn(css.target, p.activated ? css.sPass : css.sInfo)}>
      <header className={css.targetHead}>
        <h3 className={css.targetName}>{p.name}</h3>
        <div className={css.tags}>
          <span className={cn(css.pill, p.activated ? css.sPass : css.sInfo)}>{p.activated ? t('activated') : t('notActivated')}</span>
          {p.afflicted && <span className={cn(css.pill, css.sFail)}>{t('afflicted')}</span>}
          {p.retro && <span className={cn(css.pill, css.sInfo)}>{t('retro')}</span>}
          <span className={css.muted}>{t('house', { n: p.house })} · {p.sign} · {p.dignity}</span>
        </div>
      </header>

      <div className={css.roles}><strong>{t('roles')}:</strong> {p.roles.join(' · ')}</div>
      {p.afflictions.length > 0 && <div className={css.small}>{p.afflictions.join(' · ')}</div>}

      <div className={css.facts}>
        <Fact k={t('nakshatra')} v={p.nakshatra} />
        <Fact k={t('deity')} v={p.nakshatraDeity} />
        <Fact k={t('body')} v={p.body} />
        <Fact k={t('soul')} v={p.soul} />
        <Fact k={t('guna')} v={p.gunaLabel} />
        <Fact k={t('element')} v={p.element} />
        <Fact k={t('signElement')} v={p.signElement} />
        <Fact k={t('beej')} v={p.beej} />
      </div>
      <p className={css.text}>{p.gunaFamily}</p>

      <div className={css.levels}>
        <div className={css.level}><div className={css.levelK}>{t('graha')}</div><div>{p.levels.graha}</div></div>
        <div className={css.level}><div className={css.levelK}>{t('devata')}</div><div>{p.levels.devata}</div></div>
        <div className={css.level}><div className={css.levelK}>{t('avatar')}</div><div>{p.levels.avatar}</div><div className={css.small}>{p.levels.avatarWhy}</div></div>
      </div>

      <div className={css.grid2}>
        <div>
          <h4 className={css.subTitle}>{t('deitiesTitle')}</h4>
          <dl className={css.dl}>
            <dt>{t('jaimini')}</dt><dd>{p.deities.jaimini}</dd>
            <dt>{t('parashara')}</dt><dd>{p.deities.parashara}</dd>
            <dt>{t('adhi')}</dt><dd>{p.deities.adhi}</dd>
            <dt>{t('pratyadhi')}</dt><dd>{p.deities.pratyadhi}</dd>
          </dl>
        </div>
        <div>
          <h4 className={css.subTitle}>{t('practice')}</h4>
          <dl className={css.dl}>
            <dt>{t('direction')}</dt><dd>{p.practice.direction} ({p.practice.dikpala})</dd>
            <dt>{t('time')}</dt><dd>{p.practice.time}</dd>
            <dt>{t('japa')}</dt><dd>{p.practice.japa.toLocaleString('en-IN')}</dd>
            <dt>{t('samidha')}</dt><dd>{p.practice.samidha}</dd>
            <dt>{t('gem')}</dt><dd>{p.gem.name} — <span className={p.gem.allowed ? css.okText : css.noText}>{p.gem.allowed ? t('gemOk') : t('gemNo')}</span></dd>
          </dl>
          <p className={css.small}>{t('minDays', { n: p.practice.minDays })} · {p.gem.note}</p>
        </div>
      </div>

      <div>
        <h4 className={css.subTitle}>{t('remedies')}</h4>
        <ul className={css.remedies}>
          {p.remedies.map((r, i) => (
            <li key={i}>
              <span className={css.kind}>{t(`kind.${r.kind}`)}</span>
              <span>{r.text}{r.when && <span className={css.muted}> — {r.when}</span>}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={css.grid2}>
        <div><h4 className={css.subTitle}>{t('weak')}</h4><p className={css.text}>{p.weakSigns}</p></div>
        <div><h4 className={css.subTitle}>{t('behaviour')}</h4><p className={css.text}>{p.behaviour}</p></div>
      </div>

      {p.avoid.length > 0 && (
        <div className={css.avoid}>
          <h4 className={css.subTitle}>{t('avoid')}</h4>
          <ul className={css.list}>{p.avoid.map((a, i) => <li key={i}>{a}</li>)}</ul>
        </div>
      )}
    </article>
  )
}

function Fact({ k, v }: { k: string; v: string }) {
  return <div className={css.fact}><div className={css.factK}>{k}</div><div className={css.factV}>{v}</div></div>
}

/** Exported for __tests__/ui/remedyWorkbench.test.tsx. */
export function Mantra({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies.mantra')
  const ts = useTranslations('remedies.status')
  const m = data.mantra
  const r = m.reference
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('intro')}</p>
      <div className={cn(css.verdict, PATRA_CLASS[m.patra.verdict])}>
        <div className={css.verdictHead}><span className={css.verdictTag}>{t('patra')}</span></div>
        <h2 className={css.verdictTitle}>{m.patra.title}</h2>
        <p className={css.text}>{m.patra.summary}</p>
        <p className={css.small}>{m.patra.length}</p>
      </div>
      <ol className={css.gates}>
        {m.patra.checks.map((c) => (
          <li key={c.id} className={cn(css.gate, STATUS_CLASS[c.status])}>
            <div className={css.gateHead}>
              <h3 className={css.gateTitle}>{c.label}</h3>
              <Pill status={c.status} label={ts(c.status)} />
            </div>
            <p className={css.text}>{c.note}</p>
          </li>
        ))}
      </ol>

      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('method')}</h3>
        <ul className={css.list}>{m.patra.method.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>

      <div className={css.grid2}>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('yogas')}</h3>
          {m.yogas.length ? <Rows rows={m.yogas.map((y) => [y.label, y.meaning])} /> : <p className={css.small}>{t('noYogas')}</p>}
        </div>
        {m.upasana && (
          <div className={css.card}>
            <h3 className={css.cardTitle}>{t('upasana')}</h3>
            <p className={css.text}><strong>{m.upasana.planet}</strong> → {m.upasana.upasana}</p>
            {m.upasana.notes.map((n, i) => <p key={i} className={css.small}>{n}</p>)}
          </div>
        )}
      </div>

      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('akshara', { sign: m.akshara.moonSign })}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <tbody>
              {m.akshara.rows.map((row) => (
                <tr key={row.sign}><th>{row.sign}</th><td lang="hi">{row.letters}</td><td><span className={cn(css.pill, AKSHARA_CLASS[row.status])}>{t(`aksharaStatus.${row.status}`)}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.small}>{m.akshara.note}</p>
      </div>

      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('days')}</h3>
        {m.days ? (
          <>
            {m.days.today && <p className={css.text}><strong>{t('today')}:</strong> <DayLine d={m.days.today} /></p>}
            {m.days.good.length ? (
              <div className={css.tableWrap}>
                <table className={css.table}>
                  <thead><tr><th>{t('date')}</th><th>{t('tithi')}</th><th>{t('nakshatra')}</th><th>{t('yoga')}</th><th>{t('karana')}</th><th /></tr></thead>
                  <tbody>
                    {m.days.good.map((d) => (
                      <tr key={d.date}>
                        <th>{d.date} · {d.weekday}</th><td>{d.tithi}</td><td>{d.nakshatra}</td><td>{d.yoga}</td><td>{d.karana}</td>
                        <td><span className={cn(css.pill, GRADE_CLASS[d.grade])}>{t(`grade.${d.grade}`)}</span>{d.notes.length > 0 && <div className={css.small}>{d.notes.join(' · ')}</div>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className={css.small}>{t('noDays')}</p>}
            <p className={css.small}>{m.days.note}</p>
          </>
        ) : <p className={css.small}>{t('noCalendar')}</p>}
      </div>

      <div className={css.refGrid}>
        <div className={css.card}><h3 className={css.cardTitle}>{t('muhurta')}</h3><Rows rows={r.muhurta.map((x) => [x.limb, x.good])} /><ul className={cn(css.list, css.gapTop)}>{r.months.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div className={css.card}><h3 className={css.cardTitle}>{t('rules')}</h3><ul className={css.list}>{r.rules.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('beforeJapa')}</h3><ul className={css.list}>{r.beforeJapa.map((x, i) => <li key={i}>{x}</li>)}</ul>
          <h3 className={cn(css.cardTitle, css.gapTop)}>{t('interruptions')}</h3><ul className={css.list}>{r.interruptions.map((x, i) => <li key={i}>{x}</li>)}</ul>
          <h3 className={cn(css.cardTitle, css.gapTop)}>{t('sutak')}</h3><ul className={css.list}>{r.sutak.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
        <div className={css.card}><h3 className={css.cardTitle}>{t('giving')}</h3><ul className={css.list}>{r.giving.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('types')}</h3><ul className={css.list}>{r.types.map((x, i) => <li key={i}>{x}</li>)}</ul>
          <h3 className={cn(css.cardTitle, css.gapTop)}>{t('classes')}</h3><ul className={css.list}>{r.classes.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('kula')}</h3>
          <ul className={css.list}><li>{r.kaliKula}</li><li>{r.shriKula}</li><li>{r.siddhaVidya}</li></ul>
        </div>
        <div className={css.card}><h3 className={css.cardTitle}>{t('siddhis')}</h3><ul className={css.list}>{r.siddhis.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      </div>

      <h2 className={css.cardTitle}>{t('texts')}</h2>
      <p className={css.small}>{t('textsNote')}</p>
      <div className={css.refGrid}>
        {data.texts.map((g) => (
          <div key={g.id} className={cn(css.card, g.id === 'ganesha' && css.span2)}>
            <h3 className={css.cardTitle}>{g.title}</h3>
            <dl className={css.dl}>
              {g.items.map((x, i) => (
                <Fragment key={i}>
                  <dt>{x.name}{x.heard && <span className={cn(css.pill, css.sWarn)}>{t('heard')}</span>}</dt>
                  <dd><span lang="sa">{x.text}</span>{x.note && <div className={css.small}>{x.note}</div>}</dd>
                </Fragment>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  )
}

function DayLine({ d }: { d: MantraDay }) {
  const t = useTranslations('remedies.mantra')
  return (
    <>
      {d.date} · {d.weekday}, {d.tithi}, {d.nakshatra}, {d.yoga}, {d.karana} ({d.month}) — <span className={cn(css.pill, GRADE_CLASS[d.grade])}>{t(`grade.${d.grade}`)}</span>
      {d.notes.length > 0 && <span className={css.muted}> · {d.notes.join(' · ')}</span>}
    </>
  )
}

/** Exported for __tests__/ui/remedyWorkbench.test.tsx. */
export function Problems({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies.problems')
  const p = data.problems
  const [areaId, setAreaId] = useState<ProblemAreaId>('career')
  const area = p.areas.find(a => a.id === areaId) ?? p.areas[0]!
  const list = (items: string[]) => <ul className={css.list}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('intro')}</p>
      <div className={css.grid2}>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('jupiter')} · <span className={cn(css.pill, p.jupiter.weak ? css.sWarn : css.sPass)}>{t(p.jupiter.weak ? 'weak' : 'free')}</span></h3>
          {p.jupiter.why.length > 0 && <p className={css.muted}>{p.jupiter.why.join(' · ')}</p>}
          <p className={css.text}>{p.jupiter.note}</p>
          {p.lending && <p className={css.text}><strong>{t('lending')}:</strong> {p.lending}</p>}
        </div>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('days')}</h3>
          <div className={css.tableWrap}>
            <table className={css.table}>
              <thead><tr><th>{t('house')}</th><th>{t('basis')}</th><th>{t('minDays')}</th></tr></thead>
              <tbody>
                {p.days.map(d => (
                  <tr key={d.house}><th>{d.house}</th><td className={css.small}>{d.basis}</td><td>{d.days.join(' / ')}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={css.small}>{t('daysNote')}</p>
        </div>
      </div>
      <nav className={css.tabs} role="tablist" aria-label={t('areas')}>
        {p.areas.map(a => (
          <button key={a.id} type="button" role="tab" aria-selected={a.id === area.id} className={cn(css.tab, a.id === area.id && css.tabOn)} onClick={() => setAreaId(a.id)}>{a.title}</button>
        ))}
      </nav>
      <div className={css.card}><h3 className={css.cardTitle}>{t('check')}</h3>{list(area.check)}</div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('byProblem', { area: area.title })}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('problem')}</th><th>{t('deity')}</th><th>{t('remedy')}</th></tr></thead>
            <tbody>
              {area.rows.map((r, i) => <tr key={i}><td>{r.problem}</td><th>{r.deity}</th><td>{r.remedy}</td></tr>)}
            </tbody>
          </table>
        </div>
        {area.notes.length > 0 && list(area.notes)}
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('summary')}</h3>
        <p className={css.small}>{t('summaryNote')}</p>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('problem')}</th><th>{t('deity')}</th><th>{t('mantra')}</th><th>{t('duration')}</th></tr></thead>
            <tbody>
              {p.summary.map((r, i) => <tr key={i}><td>{r.problem}</td><th>{r.deity}</th><td>{r.mantra}</td><td>{r.duration}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('giving')}</h3>{list(p.giving)}</div>
      <div className={css.grid2}>
        <div className={css.card}><h3 className={css.cardTitle}>{t('direction')}</h3>{list(p.direction)}</div>
        <div className={css.card}><h3 className={css.cardTitle}>{t('match')}</h3>{list(p.match)}</div>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('doshas')}</h3>
        <p className={css.small}>{t('doshasNote')}</p>
        <div className={css.grid2}>
          {p.doshas.map(d => (
            <div key={d.id} className={css.card}>
              <h4 className={css.cardTitle}>{d.name} · <span className={cn(css.pill, DOSHA_CLASS[d.level])}>{t(`level.${d.level}`)}</span></h4>
              {d.signs.length > 0 && list(d.signs)}
              <dl className={css.dl}>
                <dt>{t('looks')}</dt><dd>{d.looks}</dd>
                <dt>{t('effects')}</dt><dd>{d.effects}</dd>
                <dt>{t('remedies')}</dt><dd>{d.remedies}</dd>
              </dl>
            </div>
          ))}
        </div>
        {list(p.doshaNotes)}
      </div>
      <div className={css.grid2}>
        <div className={css.card}><h3 className={css.cardTitle}>{t('addiction')}</h3>{list(p.addiction)}</div>
        <div className={css.card}>
          <h3 className={css.cardTitle}>{t('snakeDreams')}</h3>{list(p.snakeDreams)}
          <h3 className={css.cardTitle}>{t('practice')}</h3>{list(p.practice)}
        </div>
      </div>
    </div>
  )
}

export function Notes({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies.notes')
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const sections = data.notes.sections
    .map(s => ({ ...s, groups: s.groups.map(g => ({ ...g, items: q ? g.items.filter(x => x.toLowerCase().includes(q) || g.title.toLowerCase().includes(q)) : g.items })).filter(g => g.items.length) }))
    .filter(s => s.groups.length)
  const shown = sections.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.items.length, 0), 0)
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('intro', { n: data.notes.count })}</p>
      <label className={css.field}>
        {t('search')}
        <input type="search" className="input" value={query} placeholder={t('placeholder')} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {q && <p className={css.small}>{t('found', { n: shown })}</p>}
      <nav className={css.tags} aria-label={t('topics')}>
        {sections.map(s => <a key={s.id} href={`#notes-${s.id}`} className={cn(css.pill, css.sInfo)}>{s.title}</a>)}
      </nav>
      {sections.map(s => (
        <section key={s.id} id={`notes-${s.id}`} className={css.card}>
          <h3 className={css.cardTitle}>{s.title}</h3>
          {s.groups.map((g, i) => (
            <Fragment key={i}>
              <h4 className={css.notesHead}>{g.title}</h4>
              <ul className={cn(css.list, css.notesList)}>{g.items.map((x, j) => <li key={j}>{x}</li>)}</ul>
            </Fragment>
          ))}
        </section>
      ))}
      {sections.length === 0 && <p className={css.muted}>{t('none')}</p>}
    </div>
  )
}

export function Gems({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies.gems')
  const g = data.gems
  const u = data.upay
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('intro')}</p>
      {g.clashes.length > 0 && (
        <div className={cn(css.verdict, css.sFail)}>
          <div className={css.verdictHead}><span className={css.verdictTag}>{t('clashes')}</span></div>
          <ul className={css.list}>{g.clashes.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      )}
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('desk')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('planet')}</th><th>{t('gem')}</th><th>{t('verdict')}</th><th>{t('metal')}</th><th>{t('finger')}</th><th>{t('when')}</th><th>{t('japa')}</th></tr></thead>
            <tbody>
              {g.rows.map((r) => (
                <tr key={r.id}>
                  <th>{r.planet}{r.house > 0 && <div className={css.small}>{t('house', { n: r.house })}</div>}</th>
                  <td>{r.gem}{r.substitute && <div className={css.small}>{t('substitute')}: {r.substitute}</div>}{r.shape && <div className={css.small}>{r.shape}</div>}</td>
                  <td><span className={cn(css.pill, GEM_CLASS[r.status])}>{t(`status.${r.status}`)}</span><div className={css.small}>{r.why.join(' ')}</div></td>
                  <td>{r.metal}</td>
                  <td>{r.finger}</td>
                  <td>{r.day} · {r.time}</td>
                  <td>{r.japa.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className={css.grid2}>
        <div className={css.card}><h3 className={css.cardTitle}>{t('notes')}</h3><ul className={css.list}>{g.notes.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div className={css.card}><h3 className={css.cardTitle}>{t('method')}</h3><ol className={css.list}>{g.method.map((x, i) => <li key={i}>{x}</li>)}</ol></div>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('mantras')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('planet')}</th><th>{t('namaskar')}</th><th>{t('beej')}</th><th>{t('tantric')}</th><th>{t('japa')}</th></tr></thead>
            <tbody>
              {g.rows.map((r) => (
                <tr key={r.id}>
                  <th>{r.planet}</th>
                  <td lang="sa">{r.mantra.namaskar ?? '—'}</td>
                  <td lang="sa">{r.mantra.beej}</td>
                  <td lang="sa">{r.mantra.tantric}{r.mantra.note && <div className={css.small}>{r.mantra.note}</div>}</td>
                  <td>{r.japa.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.small}>{t('mantrasNote')}</p>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('matrix')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th />{g.matrix.gems.map((x) => <th key={x}>{x}</th>)}</tr></thead>
            <tbody>
              {g.matrix.cells.map((row, i) => (
                <tr key={i}><th>{g.matrix.gems[i]}</th>{row.map((c, j) => <td key={j} className={REL_CLASS[c]} title={t(`rel.${c}`)}>{i === j ? '—' : REL_MARK[c]}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.small}>{t('matrixKey')}</p>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('upay')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('planet')}</th><th>{t('root')}</th><th>{t('daan')}</th><th>{t('daanWhen')}</th></tr></thead>
            <tbody>{u.rows.map((r) => <tr key={r.id}><th>{r.planet}</th><td>{r.root}</td><td>{r.daan}</td><td>{r.when}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <div className={css.refGrid}>
        <div className={css.card}><h3 className={css.cardTitle}>{t('rootRules')}</h3><ul className={css.list}>{u.rootRules.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div className={css.card}><h3 className={css.cardTitle}>{t('baths')}</h3><Rows rows={u.baths.map((b) => [b.planet, b.method])} /></div>
        <div className={css.card}><h3 className={css.cardTitle}>{t('daanRules')}</h3><ul className={css.list}>{u.daanRules.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      </div>
    </div>
  )
}

/** Exported for __tests__/ui/remedyWorkbench.test.tsx. */
export function Aries({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies.aries')
  return (
    <div className={css.stack}>
      <p className={css.intro}>{t('intro')}</p>
      <div className={css.ariesGrid}>
        {data.aries!.map((e) => (
          <div key={e.id} className={cn(css.aries, e.focus && css.ariesOn)}>
            <div className={css.ariesRole}>{e.role}</div>
            <div className={css.ariesName}>{e.name}</div>
            {e.focus && <div className={css.ariesFocus}>{t('focus', { by: e.focusBy.join(', ') })}</div>}
            <p className={css.small}><strong>{t('represents')}:</strong> {e.represents}</p>
            <p className={css.small}><strong>{t('disturbed')}:</strong> {e.disturbed}</p>
            <p className={css.text}><strong>{t('remedy')}:</strong> {e.remedy}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Exported for __tests__/ui/remedyWorkbench.test.tsx. */
export function Reference({ data }: { data: RemedyWorkbench }) {
  const t = useTranslations('remedies.reference')
  const r = data.reference
  return (
    <div className={css.refGrid}>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('hierarchy')}</h3>
        <ol className={css.list}>{r.hierarchy.map((x, i) => <li key={i}>{x}</li>)}</ol>
        <p className={cn(css.small, css.gapTop)}>{r.levelOrder}</p>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('steps')}</h3>
        <ol className={css.list}>{r.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
      </div>
      <div className={cn(css.card, css.span2)}><h3 className={css.cardTitle}>{t('deityPrinciples')}</h3><ul className={css.list}>{r.deityPrinciples.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('signDomains')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}><tbody>{r.signDomains.map((d) => <tr key={d.sign}><th>{d.sign}</th><td>{d.domain}</td><td>{d.deities}{!d.taught && <span className={css.muted}> ({t('summarised')})</span>}</td></tr>)}</tbody></table>
        </div>
      </div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('signForms')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}><tbody>{r.signForms.map((f, i) => <tr key={i}><th>{f.sign}</th><td>{f.planet}</td><td>{f.form}</td></tr>)}</tbody></table>
        </div>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('panchayatan')}</h3>
        <Rows rows={r.panchayatan.map((x) => [x.deity, <>{x.form} — <span className={css.muted}>{x.element}</span></>])} />
        <ul className={cn(css.list, css.gapTop)}>{r.kulaRules.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('swarupas')}</h3>
        <Rows rows={r.swarupas.map((x) => [`${x.deity} · ${x.level}`, x.form])} />
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('guru')}</h3>
        <Rows rows={r.guruChannels.map((x) => [x.planet, x.how])} />
        <ul className={cn(css.list, css.gapTop)}>{r.guruTeachings.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('worshipGunas')}</h3>
        <Rows rows={r.worshipGunas.map((x) => [`${x.guna} · ${x.worship}`, x.use])} />
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('purposes')}</h3>
        <ol className={css.list}>{r.purposes.map((x, i) => <li key={i}>{x}</li>)}</ol>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('situational')}</h3>
        <ul className={css.list}>{r.situational.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('mahavidya')}</h3>
        <p className={css.text}>{r.mahavidya}</p>
      </div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('checklist')}</h3><ol className={css.list}>{r.checklist.map((x, i) => <li key={i}>{x}</li>)}</ol></div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('levels')}</h3>
        <Rows rows={r.levels.map((l) => [l.label, l.works])} />
        <h3 className={cn(css.cardTitle, css.gapTop)}>{t('objectives')}</h3>
        <ol className={css.list}>{r.objectives.map((x, i) => <li key={i}>{x}</li>)}</ol>
      </div>
      <div className={cn(css.card, css.span2)}><h3 className={css.cardTitle}>{t('principles')}</h3><ul className={css.list}>{r.principles.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('directions')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}><tbody>{r.directions.map((d) => <tr key={d.id}><th>{d.label}</th><td>{d.dikpala}</td><td>{d.use}</td></tr>)}</tbody></table>
        </div>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('gunas')}</h3>
        <Rows rows={r.gunas.map((g) => [g.label, <>{g.family} — <span className={css.muted}>{g.effect}</span></>])} />
        <h3 className={cn(css.cardTitle, css.gapTop)}>{t('elementBeej')}</h3>
        <Rows rows={r.elementBeej.map((e) => [e.beej, <>{e.element} — <span className={css.muted}>{e.tools}</span></>])} />
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('beej')}</h3>
        <Rows rows={r.beej.map((b) => [b.beej, b.meaning])} />
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('yuga')}</h3>
        <Rows rows={r.yuga.map((y) => [y.time, `${y.yuga} · ${y.sign}`])} />
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('vargaLayers')}</h3>
        <Rows rows={r.vargaLayers.map((v) => [v.range, v.label])} />
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('avatars')}</h3>
        <Rows rows={r.avatars.map((a) => [a.planet, <>{a.avatar} — <span className={css.muted}>{a.devata}</span></>])} />
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('adityas')}</h3>
        <Rows rows={r.adityas.map((a) => [a.sign, `${a.aditya} · ${a.month}`])} />
      </div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('belpatra')}</h3>
        <ul className={css.list}>{r.belpatra.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('cases')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('caseProblem')}</th><th>{t('caseReason')}</th><th>{t('caseRemedy')}</th></tr></thead>
            <tbody>{r.cases.map((c, i) => <tr key={i}><th>{c.problem}</th><td>{c.reason}</td><td>{c.remedy}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('quick')}</h3>
        <ul className={css.list}>{r.quick.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('counsel')}</h3>
        <ul className={css.list}>{r.counsel.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      <div className={cn(css.card, css.span2)}><h3 className={css.cardTitle}>{t('clientRules')}</h3><ul className={css.list}>{r.clientRules.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('areas')}</h3><ul className={css.list}>{r.areas.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('ganesha')}</h3><ul className={css.list}>{r.ganesha.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('festival')}</h3><ul className={css.list}>{r.festival.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('nadis')}</h3><ul className={css.list}>{r.nadis.map((x, i) => <li key={i}>{x}</li>)}</ul>
        <h3 className={cn(css.cardTitle, css.gapTop)}>{t('shraps')}</h3><ol className={css.list}>{r.shraps.map((x, i) => <li key={i}>{x}</li>)}</ol>
        <p className={css.small}>{t('shrapsNote')}</p>
      </div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('ladder')}</h3><ol className={css.list}>{r.ladder.map((x, i) => <li key={i}>{x}</li>)}</ol></div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('comingTopics')}</h3><ul className={css.list}>{r.comingTopics.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('healthCases')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}>
            <thead><tr><th>{t('caseWho')}</th><th>{t('caseProblem')}</th><th>{t('casePlanets')}</th><th>{t('caseDasha')}</th><th>{t('caseOutlook')}</th></tr></thead>
            <tbody>{r.healthCases.map((c, i) => <tr key={i}><th>{c.who}</th><td>{c.problem}</td><td>{c.planets}</td><td>{c.dasha}</td><td>{c.outlook}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <div className={cn(css.card, css.span2)}><h3 className={css.cardTitle}>{t('healthReading')}</h3><ul className={css.list}>{r.healthReading.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={css.card}><h3 className={css.cardTitle}>{t('sankalpa')}</h3><ul className={css.list}>{r.sankalpa.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div className={css.card}>
        <h3 className={css.cardTitle}>{t('bodyMap')}</h3>
        <div className={css.tableWrap}>
          <table className={css.table}><tbody>{r.bodyMap.map(b => <tr key={b.planet}><th>{b.planet}</th><td>{b.body}</td></tr>)}</tbody></table>
        </div>
        <h3 className={cn(css.cardTitle, css.gapTop)}>{t('healthVargas')}</h3><ul className={css.list}>{r.healthVargas.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      <div className={cn(css.card, css.span2)}>
        <h3 className={css.cardTitle}>{t('sources')}</h3>
        <ol className={css.list}>{r.sources.map((x, i) => <li key={i}>{x}</li>)}</ol>
        <p className={cn(css.small, css.gapTop)}>{r.verify}</p>
      </div>
    </div>
  )
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className={css.dl}>
      {rows.map(([k, v], i) => <Fragment key={i}><dt>{k}</dt><dd>{v}</dd></Fragment>)}
    </dl>
  )
}
