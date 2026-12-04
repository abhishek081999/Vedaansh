'use client'

import React, { useMemo, useState } from 'react'
import {
  LayoutDashboard, Orbit, Home, Layers, Sparkles, Clock, Star, Crown,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { AYANAMSHA_NAMES, GRAHA_NAMES, NAKSHATRA_NAMES, RASHI_SHORT } from '@/types/astrology'
import { GRAHA_HI, GRAHA_SHORT_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { cn } from '@/lib/ui/cn'
import { buildKPAnalysis, type KPAnalysis, type KPEventAnalysis, type KPVerdict } from '@/lib/engine/kpAdvanced'
import { kpSubTable } from '@/lib/engine/kpCore'
import styles from './KPStellarPanel.module.css'

type T = ReturnType<typeof useTranslations>
type UserPlan = 'free' | 'gold' | 'platinum'
type Tab = 'overview' | 'planets' | 'cusps' | 'significators' | 'predictions' | 'dasha' | 'nakshatra' | 'rp'

const TABS: { id: Tab; icon: typeof Layers }[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'predictions', icon: Sparkles },
  { id: 'planets', icon: Orbit },
  { id: 'cusps', icon: Home },
  { id: 'significators', icon: Layers },
  { id: 'dasha', icon: Clock },
  { id: 'nakshatra', icon: Star },
  { id: 'rp', icon: Crown },
]

interface KPStellarPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

// ── Shared helpers ────────────────────────────────────────────

interface Fmt {
  t: T
  hi: boolean
  tag: string
  graha: (id: GrahaId) => string
  short: (id: GrahaId) => string
  sign: (r: Rashi) => string
  nak: (i: number) => string
  dms: (deg: number) => string
  pos: (lon: number) => string
  date: (iso: string) => string
}

function useFmt(): Fmt {
  const t = useTranslations('chartTools.kp')
  const { hi, tag } = useLang()
  return useMemo(() => {
    const dms = (deg: number) => {
      const total = Math.round(deg * 3600)
      const d = Math.floor(total / 3600)
      const m = Math.floor((total % 3600) / 60)
      const s = total % 60
      return `${d}°${String(m).padStart(2, '0')}′${String(s).padStart(2, '0')}″`
    }
    const sign = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_SHORT[r])
    return {
      t, hi, tag, dms,
      graha: (id) => (hi ? GRAHA_HI[id] : GRAHA_NAMES[id]) ?? id,
      short: (id) => (hi ? GRAHA_SHORT_HI[id] : id) ?? id,
      sign,
      nak: (i) => (hi ? NAKSHATRA_HI[i] : NAKSHATRA_NAMES[i]) ?? '',
      pos: (lon) => {
        const r = (Math.floor((((lon % 360) + 360) % 360) / 30) + 1) as Rashi
        return `${sign(r)} ${dms(lon - (r - 1) * 30)}`
      },
      date: (iso) => new Date(iso).toLocaleDateString(tag, { year: 'numeric', month: 'short', day: 'numeric' }),
    }
  }, [t, hi, tag])
}

const VERDICT_COLOR: Record<KPVerdict, string> = {
  strong: 'var(--teal)', promised: 'var(--teal)', mixed: 'var(--gold)', weak: 'var(--text-muted)', denied: 'var(--rose)',
}

const CHIP_TONE = { gold: styles.chipGold, teal: styles.chipTeal, muted: styles.chipMuted, rose: styles.chipRose }

function Chip({ children, tone = 'gold', title }: { children: React.ReactNode; tone?: 'gold' | 'teal' | 'muted' | 'rose'; title?: string }) {
  return <span title={title} className={cn(styles.chip, CHIP_TONE[tone])}>{children}</span>
}

function Chips({ children }: { children: React.ReactNode }) {
  return <div className={styles.chips}>{children}</div>
}

function Houses({ houses, f, highlight, against }: { houses: number[]; f: Fmt; highlight?: number[]; against?: number[] }) {
  if (!houses.length) return <span className={styles.cMuted}>{f.t('none')}</span>
  return (
    <Chips>
      {houses.map((h) => (
        <Chip key={h} tone={highlight?.includes(h) ? 'teal' : against?.includes(h) ? 'rose' : 'muted'} title={f.t(`themes.${h}`)}>
          {f.t('h', { n: h })}
        </Chip>
      ))}
    </Chips>
  )
}

function Grahas({ ids, f, emphasise }: { ids: GrahaId[]; f: Fmt; emphasise?: GrahaId[] }) {
  if (!ids.length) return <span className={styles.cMuted}>{f.t('none')}</span>
  return (
    <Chips>
      {ids.map((id) => (
        <Chip key={id} tone={emphasise?.includes(id) ? 'teal' : 'gold'} title={f.graha(id)}>{f.short(id)}</Chip>
      ))}
    </Chips>
  )
}

function Table({ head, children, minWidth = 560 }: { head: React.ReactNode; children: React.ReactNode; minWidth?: number }) {
  return (
    <div className={cn('card', styles.tableCard)}>
      <div className={styles.tableScroll}>
        <table className={styles.table} style={{ minWidth }}>
          <thead className={styles.thead}>{head}</thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  )
}

/** Header cells, one per label. */
function Heads({ labels }: { labels: string[] }) {
  return <tr>{labels.map((l, i) => <th key={i} className={styles.th}>{l}</th>)}</tr>
}

// ── Panel ─────────────────────────────────────────────────────

export function KPStellarPanel({ chart, userPlan = 'free' }: KPStellarPanelProps) {
  const f = useFmt()
  const { t } = f
  const [tab, setTab] = useState<Tab>('overview')
  const kp = useMemo(() => buildKPAnalysis(chart), [chart])

  if (!kp) {
    return <div className={cn('card', styles.unavailable)}>{t('unavailable')}</div>
  }

  const ayanamsha = AYANAMSHA_NAMES[chart.meta.settings.ayanamsha] ?? chart.meta.settings.ayanamsha
  const systemKey = (['placidus', 'whole_sign', 'equal', 'bhava_chalita'] as const).find((s) => s === kp.houseSystem) ?? 'placidus'

  return (
    <div className={cn('fade-up', styles.root)}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          {t('title')}
        </h2>
        <p className={cn(styles.muted, styles.mt2)}>{t('subtitle')}</p>
        <div className={styles.basisRow}>
          <Chip tone="muted">{t('basis', { system: t(`system.${systemKey}`), ayanamsha })}</Chip>
        </div>
        {kp.houseSystem !== 'placidus' && <p className={cn(styles.muted, styles.mt5, styles.warn)}>{t('basisWarn')}</p>}
        {chart.meta.settings.ayanamsha !== 'krishnamurti' && <p className={cn(styles.muted, styles.mt4, styles.small)}>{t('ayanamshaTip')}</p>}
      </header>

      <nav aria-label={t('tabsAria')} role="tablist" className={styles.tabs}>
        {TABS.map(({ id, icon: Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={cn(styles.tab, active && styles.tabOn)}
            >
              <Icon size={14} aria-hidden />
              {t(`tabs.${id}`)}
            </button>
          )
        })}
      </nav>

      <div role="tabpanel">
        {tab === 'overview' && <Overview kp={kp} f={f} userPlan={userPlan} onOpen={setTab} />}
        {tab === 'predictions' && (
          <PlanGate userPlan={userPlan} required="gold" featureName={t('pred.featureName')}>
            <Predictions kp={kp} f={f} />
          </PlanGate>
        )}
        {tab === 'planets' && <Planets kp={kp} f={f} />}
        {tab === 'cusps' && <Cusps kp={kp} f={f} />}
        {tab === 'significators' && <Significators kp={kp} f={f} />}
        {tab === 'dasha' && <DashaNow kp={kp} f={f} />}
        {tab === 'nakshatra' && <Nakshatras kp={kp} f={f} />}
        {tab === 'rp' && <RulingPlanets kp={kp} f={f} />}
      </div>
    </div>
  )
}

// ── Overview ──────────────────────────────────────────────────

const VERDICT_RANK: Record<KPVerdict, number> = { strong: 4, promised: 3, mixed: 2, weak: 1, denied: 0 }

function Overview({ kp, f, userPlan, onOpen }: { kp: KPAnalysis; f: Fmt; userPlan: UserPlan; onOpen: (t: Tab) => void }) {
  const { t } = f
  const lagna = kp.cusps[0]
  const moon = kp.planets.find((p) => p.id === 'Mo')
  const top = [...kp.events].sort((a, b) => VERDICT_RANK[b.verdict] - VERDICT_RANK[a.verdict] || b.score - a.score).slice(0, 4)
  const locked = userPlan === 'free'

  return (
    <div className={cn(styles.grid, styles.gap85, styles.cols280)}>
      <section className={styles.box}>
        <h3 className={styles.sectionTitle}>{t('overview.lagnaCsl')}</h3>
        <div className={cn(styles.grid, styles.gap45, styles.fs82)}>
          <LordLine label={t('overview.lagna')} f={f} pos={f.pos(lagna.lon)} lords={[lagna.signLord, lagna.starLord, lagna.subLord, lagna.subSubLord]} />
          {moon && <LordLine label={t('overview.moon')} f={f} pos={f.pos(moon.lon)} lords={[moon.signLord, moon.starLord, moon.subLord, moon.subSubLord]} />}
        </div>
        <p className={cn(styles.muted, styles.mt6)}>
          {t('overview.lagnaCslText', { csl: f.graha(lagna.subLord), houses: lagna.cslSignifies.join(', ') || t('none') })}
        </p>
      </section>

      <section className={styles.box}>
        <h3 className={styles.sectionTitle}>{t('overview.dasha')}</h3>
        {kp.dashaNow ? (
          <div className={cn(styles.grid, styles.gap5)}>
            {kp.dashaNow.levels.map((l) => (
              <div key={l.level} className={cn(styles.between, styles.center, styles.wrap)}>
                <span className={styles.fs8}>
                  <span className={styles.cMuted}>{t(`dasha.${l.level}`)} · </span>
                  <strong className={styles.gold}>{f.graha(l.lord)}</strong>
                </span>
                <Houses houses={l.signifies} f={f} highlight={kp.dashaNow!.commonHouses} />
              </div>
            ))}
            <div className={styles.mt3}>
              <div className={styles.activeLabel}>{t('overview.activeNow')}</div>
              {kp.dashaNow.activeEvents.length
                ? <Chips>{kp.dashaNow.activeEvents.map((e) => <Chip key={e} tone="teal">{t(`events.${e}`)}</Chip>)}</Chips>
                : <p className={styles.muted}>{t('dasha.noneActive')}</p>}
            </div>
          </div>
        ) : <p className={styles.muted}>{t('dasha.unavailable')}</p>}
      </section>

      <section className={styles.box}>
        <h3 className={styles.sectionTitle}>{t('overview.rp')}</h3>
        {kp.rulingPlanets ? <Grahas ids={kp.rulingPlanets.ordered} f={f} /> : <p className={styles.muted}>{t('none')}</p>}
        <p className={cn(styles.muted, styles.mt6, styles.small)}>{t('rp.verifyText')}</p>
      </section>

      <section className={styles.box}>
        <h3 className={styles.sectionTitle}>{t('overview.topEvents')}</h3>
        <div className={cn(styles.grid, styles.gap45, locked && styles.locked)} aria-hidden={locked || undefined}>
          {top.map((e) => (
            <div key={e.id} className={cn(styles.between, styles.fs82)}>
              <span>{t(`events.${e.id}`)}</span>
              <span className={styles.verdict} style={{ color: VERDICT_COLOR[e.verdict] }}>{t(`verdict.${e.verdict}`)}</span>
            </div>
          ))}
        </div>
        <button className={cn('btn btn-sm btn-secondary', styles.mt75)} onClick={() => onOpen('predictions')}>
          {t('overview.seeAll')}
        </button>
      </section>
    </div>
  )
}

function LordLine({ label, pos, lords, f }: { label: string; pos: string; lords: GrahaId[]; f: Fmt }) {
  return (
    <div className={cn(styles.between, styles.wrap, styles.center)}>
      <span><strong>{label}</strong> <span className={styles.pos}>{pos}</span></span>
      <span className={styles.lords}>
        {lords.map((l, i) => (
          <span key={i} className={i === 2 ? styles.lordSub : styles.lord}>
            {i > 0 && <span className={styles.cMuted}> › </span>}{f.short(l)}
          </span>
        ))}
      </span>
    </div>
  )
}

// ── Predictions ───────────────────────────────────────────────

function Predictions({ kp, f }: { kp: KPAnalysis; f: Fmt }) {
  const { t } = f
  return (
    <div className={cn(styles.grid, styles.gap85)}>
      <p className={styles.muted}>{t('pred.intro')}</p>
      <div className={cn(styles.grid, styles.gap85, styles.cols330)}>
        {kp.events.map((e) => <EventCard key={e.id} e={e} f={f} />)}
      </div>
      <p className={cn(styles.muted, styles.small)}>{t('pred.disclaimer')}</p>
    </div>
  )
}

function EventCard({ e, f }: { e: KPEventAnalysis; f: Fmt }) {
  const { t } = f
  const color = VERDICT_COLOR[e.verdict]
  return (
    <article className={cn(styles.box, styles.grid, styles.gap6, styles.eventCard)} style={{ borderTopColor: color }}>
      <div className={cn(styles.between, styles.baseline, styles.wrap)}>
        <h3 className={styles.eventTitle}>{t(`events.${e.id}`)}</h3>
        <span className={styles.eventVerdict} style={{ color }}>{t(`verdict.${e.verdict}`)}</span>
      </div>
      <div>
        <div className={styles.scoreHead}>
          <span>{t('pred.primary', { n: e.primary })}</span>
          <span>{t('pred.score', { score: e.score })}</span>
        </div>
        <div className={styles.scoreTrack}>
          <div className={styles.scoreFill} style={{ width: `${e.score}%`, background: color }} />
        </div>
      </div>
      <div className={styles.fs8}>
        {t('pred.chain', { csl: f.graha(e.csl), star: f.graha(e.cslStar), sub: f.graha(e.cslSub) })}
      </div>
      <Field label={t('pred.hits')}>
        <Houses houses={[...new Set([...e.favourableHit, ...e.adverseHit])].sort((a, b) => a - b)} f={f} highlight={e.favourableHit} against={e.adverseHit} />
      </Field>
      <div className={styles.halves}>
        <Field label={t('pred.favourable')}><Houses houses={e.favourable} f={f} highlight={e.favourable} /></Field>
        <Field label={t('pred.adverse')}><Houses houses={e.adverse} f={f} against={e.adverse} /></Field>
      </div>
      <Field label={t('pred.significators')}><Grahas ids={e.significators} f={f} emphasise={e.rpConfirmed} /></Field>
      {e.rpConfirmed.length > 0 && (
        <Field label={t('pred.rpConfirmed')}><Grahas ids={e.rpConfirmed} f={f} emphasise={e.rpConfirmed} /></Field>
      )}
      <Field label={t('pred.windows')}>
        {e.windows.length === 0 ? <p className={styles.muted}>{t('pred.noWindows')}</p> : (
          <ul className={styles.windows}>
            {e.windows.map((w) => (
              <li key={`${w.md}-${w.ad}-${w.start}`} className={styles.window}>
                <span>
                  <strong>{t('pred.window', { md: f.graha(w.md), ad: f.graha(w.ad) })}</strong>
                  {w.current && <> <Chip tone="teal">{t('pred.now')}</Chip></>}
                </span>
                <span className={styles.cMuted}>{f.date(w.start)} – {f.date(w.end)} · {t('pred.strength', { n: w.strength })}</span>
              </li>
            ))}
          </ul>
        )}
      </Field>
    </article>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className={styles.fieldLabel}>{label}</div>
      {children}
    </div>
  )
}

// ── Planets ───────────────────────────────────────────────────

function Planets({ kp, f }: { kp: KPAnalysis; f: Fmt }) {
  const { t } = f
  return (
    <div className={cn(styles.grid, styles.gap85)}>
      <Table minWidth={760} head={
        <Heads labels={[t('col.planet'), t('col.position'), t('col.nakshatra'), t('col.signLord'), t('col.starLord'), t('col.subLord'), t('col.subSub'), t('col.bhava'), t('col.owns')]} />
      }>
        {kp.planets.map((p) => (
          <tr key={p.id} className={styles.row}>
            <td className={cn(styles.td, styles.bold)}>{f.graha(p.id)}{p.retro && <span className={styles.cMuted}> ℞</span>}</td>
            <td className={cn(styles.td, styles.tdMono)}>{f.pos(p.lon)}</td>
            <td className={styles.td}>{f.nak(p.nakshatraIndex)} <span className={styles.pada}>{t('nak.pada', { n: p.pada })}</span></td>
            <td className={styles.td}>{f.graha(p.signLord)}</td>
            <td className={styles.td}>{f.graha(p.starLord)}</td>
            <td className={cn(styles.td, styles.tdGold)}>{f.graha(p.subLord)}</td>
            <td className={styles.td}>{f.graha(p.subSubLord)}</td>
            <td className={cn(styles.td, styles.bold)}>{p.house}</td>
            <td className={styles.td}>{p.owns.join(', ') || t('none')}</td>
          </tr>
        ))}
      </Table>

      <section>
        <h3 className={styles.sectionTitle}>{t('steps.title')}</h3>
        <p className={cn(styles.muted, styles.mb75)}>{t('steps.intro')}</p>
        <div className={cn(styles.grid, styles.gap75, styles.cols290)}>
          {kp.planets.map((p) => (
            <article key={p.id} className={cn(styles.box, styles.grid, styles.gap5)}>
              <div className={cn(styles.between, styles.baseline)}>
                <strong className={styles.gold}>{f.graha(p.id)}</strong>
                <span className={styles.metaSmall}>{t('flags.horary', { n: p.horaryNumber })}</span>
              </div>
              <StepRow label={t('steps.s1')} houses={p.steps.starOccupies} f={f} />
              <StepRow label={t('steps.s2')} houses={p.steps.occupies} f={f} />
              <StepRow label={t('steps.s3')} houses={p.steps.starOwns} f={f} />
              <StepRow label={t('steps.s4')} houses={p.steps.owns} f={f} />
              {p.steps.agent.length > 0 && <StepRow label={t('steps.agent')} houses={p.steps.agent} f={f} />}
              <StepRow label={`${t('steps.sub')} (${f.short(p.subLord)})`} houses={p.subSignifies} f={f} />
              <PlanetFlags p={p} f={f} />
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function StepRow({ label, houses, f }: { label: string; houses: number[]; f: Fmt }) {
  return (
    <div className={cn(styles.between, styles.center)}>
      <span className={styles.stepLabel}>{label}</span>
      <Houses houses={houses} f={f} />
    </div>
  )
}

function PlanetFlags({ p, f }: { p: KPAnalysis['planets'][number]; f: Fmt }) {
  const { t } = f
  const flags: string[] = []
  if (p.retro) flags.push(t('flags.retro'))
  if (p.inOwnStar) flags.push(t('flags.ownStar'))
  if (p.inStarOfRetro) flags.push(t('flags.retroStar'))
  if (p.inNodeStar) flags.push(t('flags.nodeStar'))
  if (p.planetsInStar.length === 0) flags.push(t('flags.emptyStar'))
  if (p.agentFor.length) flags.push(t('flags.agentFor', { names: p.agentFor.map(f.graha).join(', ') }))
  if (!flags.length) return null
  return (
    <ul className={cn(styles.list, styles.flagList)}>
      {flags.map((x) => <li key={x}>{x}</li>)}
    </ul>
  )
}

// ── Cusps ─────────────────────────────────────────────────────

function Cusps({ kp, f }: { kp: KPAnalysis; f: Fmt }) {
  const { t } = f
  return (
    <div className={cn(styles.grid, styles.gap75)}>
      <p className={styles.muted}>{t('cusp.intro')}</p>
      <Table minWidth={900} head={
        <Heads labels={[t('col.house'), t('col.cuspDegree'), t('col.signLord'), t('col.starLord'), t('col.subLord'), t('col.subSubLord'), t('col.cslStar'), t('col.cslAll'), t('col.occupants')]} />
      }>
        {kp.cusps.map((c) => (
          <tr key={c.house} className={styles.row}>
            <td className={cn(styles.td, styles.tdGold)} title={t(`themes.${c.house}`)}>{c.house}</td>
            <td className={cn(styles.td, styles.tdMono)}>{f.pos(c.lon)}</td>
            <td className={styles.td}>{f.graha(c.signLord)}</td>
            <td className={styles.td}>{f.graha(c.starLord)}</td>
            <td className={cn(styles.td, styles.tdGold)}>{f.graha(c.subLord)}</td>
            <td className={styles.td}>{f.graha(c.subSubLord)}</td>
            <td className={styles.td}><Houses houses={c.cslStarSignifies} f={f} highlight={[c.house]} /></td>
            <td className={styles.td}><Houses houses={c.cslSignifies} f={f} highlight={[c.house]} /></td>
            <td className={styles.td}><Grahas ids={c.occupants} f={f} /></td>
          </tr>
        ))}
      </Table>
    </div>
  )
}

// ── Significators ─────────────────────────────────────────────

function Significators({ kp, f }: { kp: KPAnalysis; f: Fmt }) {
  const { t } = f
  const [mode, setMode] = useState<'house' | 'planet'>('house')
  const rp = kp.rulingPlanets?.ordered ?? []
  return (
    <div className={cn(styles.grid, styles.gap75)}>
      <p className={styles.muted}>{t('sig.intro')}</p>
      <div className={styles.modeRow}>
        {(['house', 'planet'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={cn('btn btn-sm', mode === m ? 'btn-primary' : 'btn-secondary', styles.modeBtn)}>
            {t(m === 'house' ? 'sig.byHouse' : 'sig.byPlanet')}
          </button>
        ))}
      </div>
      {mode === 'house' ? (
        <Table minWidth={820} head={
          <Heads labels={[t('col.house'), t('sig.l1'), t('sig.l2'), t('sig.l3'), t('sig.l4'), t('sig.nodes'), t('sig.fruitful')]} />
        }>
          {kp.houses.map((h) => (
            <tr key={h.house} className={styles.row}>
              <td className={cn(styles.td, styles.tdGold)} title={t(`themes.${h.house}`)}>{t('house', { n: h.house })}</td>
              <td className={styles.td}><Grahas ids={h.l1} f={f} emphasise={rp} /></td>
              <td className={styles.td}><Grahas ids={h.l2} f={f} emphasise={rp} /></td>
              <td className={styles.td}><Grahas ids={h.l3} f={f} emphasise={rp} /></td>
              <td className={styles.td}><Grahas ids={h.l4} f={f} emphasise={rp} /></td>
              <td className={styles.td}><Grahas ids={h.nodes} f={f} emphasise={rp} /></td>
              <td className={styles.td}><Grahas ids={h.fruitful} f={f} emphasise={h.fruitful} /></td>
            </tr>
          ))}
        </Table>
      ) : (
        <Table minWidth={480} head={
          <Heads labels={[t('col.planet'), t('col.housesSignified'), t('steps.sub')]} />
        }>
          {kp.planets.map((p) => (
            <tr key={p.id} className={styles.row}>
              <td className={cn(styles.td, styles.bold)}>{f.graha(p.id)}</td>
              <td className={styles.td}><Houses houses={p.signifies} f={f} highlight={[...p.steps.starOccupies, ...p.steps.starOwns]} /></td>
              <td className={styles.td}><Houses houses={p.subSignifies} f={f} /></td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  )
}

// ── Dasha ─────────────────────────────────────────────────────

function DashaNow({ kp, f }: { kp: KPAnalysis; f: Fmt }) {
  const { t } = f
  const d = kp.dashaNow
  if (!d) return <p className={styles.muted}>{t('dasha.unavailable')}</p>
  return (
    <div className={cn(styles.grid, styles.gap85)}>
      <h3 className={cn(styles.sectionTitle, styles.flush)}>{t('dasha.title')}</h3>
      <div className={cn(styles.grid, styles.gap75, styles.cols260)}>
        {d.levels.map((l) => (
          <article key={l.level} className={cn(styles.box, styles.grid, styles.gap5)}>
            <div className={styles.label}>{t(`dasha.${l.level}`)}</div>
            <div className={cn(styles.between, styles.baseline, styles.wrap)}>
              <strong className={styles.lordBig}>{f.graha(l.lord)}</strong>
              <span className={styles.metaMid}>{t('dasha.until', { date: f.date(l.end) })}</span>
            </div>
            <Field label={t('dasha.signifies')}><Houses houses={l.signifies} f={f} highlight={d.commonHouses} /></Field>
            <Field label={t('dasha.subGives')}><Houses houses={l.subSignifies} f={f} /></Field>
            <ul className={styles.list}>
              {l.signifies.slice(0, 6).map((h) => <li key={h}>{t('h', { n: h })} · {t(`themes.${h}`)}</li>)}
            </ul>
          </article>
        ))}
      </div>

      <section className={styles.box}>
        <h3 className={styles.sectionTitle}>{t('dasha.common')}</h3>
        <p className={cn(styles.muted, styles.mb5)}>{t('dasha.commonIntro')}</p>
        {d.commonHouses.length ? (
          <ul className={styles.commonList}>
            {d.commonHouses.map((h) => <li key={h}><strong>{t('house', { n: h })}</strong> · {t(`themes.${h}`)}</li>)}
          </ul>
        ) : <p className={styles.muted}>{t('none')}</p>}
      </section>

      <div className={cn(styles.grid, styles.gap75, styles.cols260)}>
        <section className={styles.box}>
          <h3 className={styles.sectionTitle}>{t('dasha.active')}</h3>
          {d.activeEvents.length
            ? <Chips>{d.activeEvents.map((e) => <Chip key={e} tone="teal">{t(`events.${e}`)}</Chip>)}</Chips>
            : <p className={styles.muted}>{t('dasha.noneActive')}</p>}
        </section>
        <section className={styles.box}>
          <h3 className={styles.sectionTitle}>{t('dasha.caution')}</h3>
          {d.cautionEvents.length
            ? <Chips>{d.cautionEvents.map((e) => <Chip key={e} tone="rose">{t(`events.${e}`)}</Chip>)}</Chips>
            : <p className={styles.muted}>{t('none')}</p>}
        </section>
      </div>
    </div>
  )
}

// ── Nakshatra & 249 subs ──────────────────────────────────────

function Nakshatras({ kp, f }: { kp: KPAnalysis; f: Fmt }) {
  const { t } = f
  const [sign, setSign] = useState<number>(0)
  const [onlyOccupied, setOnlyOccupied] = useState(false)
  const table = kpSubTable()

  const marks = useMemo(() => {
    const m = new Map<number, string[]>()
    for (const p of kp.planets) (m.get(p.horaryNumber) ?? m.set(p.horaryNumber, []).get(p.horaryNumber)!).push(f.short(p.id))
    for (const c of kp.cusps) (m.get(c.horaryNumber) ?? m.set(c.horaryNumber, []).get(c.horaryNumber)!).push(t('h', { n: c.house }))
    return m
  }, [kp, f, t])

  const rows = table.filter((r) => (sign === 0 || r.rashi === sign) && (!onlyOccupied || marks.has(r.num)))

  return (
    <div className={cn(styles.grid, styles.gap1)}>
      <section>
        <h3 className={styles.sectionTitle}>{t('nak.planetsTitle')}</h3>
        <div className={cn(styles.grid, styles.gap75, styles.cols240)}>
          {kp.planets.map((p) => (
            <article key={p.id} className={cn(styles.box, styles.grid, styles.gap35)}>
              <div className={cn(styles.between, styles.baseline)}>
                <strong className={styles.gold}>{f.graha(p.id)}</strong>
                <span className={styles.metaMid}>{t('nak.pada', { n: p.pada })}</span>
              </div>
              <div className={styles.nakName}>{f.nak(p.nakshatraIndex)}</div>
              <div className={styles.nakLine}>
                {t('col.starLord')}: {f.graha(p.starLord)} · {t('col.subLord')}: <span className={styles.tdGold}>{f.graha(p.subLord)}</span>
              </div>
              <div className={styles.monoLine}>
                {t('nak.inNak', { deg: f.dms(p.degInNakshatra) })}
              </div>
              <div className={styles.monoLine}>
                {t('nak.subSpan', { from: f.pos(p.subStart), to: f.pos(p.subEnd) })}
              </div>
              <div className={styles.metaSmall}>{t('flags.horary', { n: p.horaryNumber })}</div>
            </article>
          ))}
        </div>
      </section>

      <section className={cn(styles.grid, styles.gap6)}>
        <h3 className={cn(styles.sectionTitle, styles.flush)}>{t('nak.tableTitle')}</h3>
        <p className={styles.muted}>{t('nak.tableIntro')}</p>
        <div className={styles.filters}>
          <label className={styles.filter}>
            {t('nak.filterSign')}
            <select className={cn('input', styles.select)} value={sign} onChange={(e) => setSign(Number(e.target.value))}>
              <option value={0}>{t('nak.allSigns')}</option>
              {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{f.sign((i + 1) as Rashi)}</option>)}
            </select>
          </label>
          <label className={styles.filter}>
            <input type="checkbox" checked={onlyOccupied} onChange={(e) => setOnlyOccupied(e.target.checked)} />
            {t('nak.onlyOccupied')}
          </label>
        </div>
        <div className={styles.subTable}>
          <Table minWidth={640} head={
            <Heads labels={[t('col.num'), t('col.span'), t('col.nakshatra'), t('col.signLord'), t('col.starLord'), t('col.subLord'), t('nak.here')]} />
          }>
            {rows.map((r) => {
              const here = marks.get(r.num)
              return (
                <tr key={r.num} className={cn(styles.row, here && styles.rowHere)}>
                  <td className={cn(styles.td, styles.bold)}>{r.num}</td>
                  <td className={cn(styles.td, styles.tdMono, styles.tdMonoSmall)}>{f.pos(r.start)} – {f.dms(r.end - (r.rashi - 1) * 30)}</td>
                  <td className={styles.td}>{f.nak(r.nakshatraIndex)}</td>
                  <td className={styles.td}>{f.graha(r.signLord)}</td>
                  <td className={styles.td}>{f.graha(r.starLord)}</td>
                  <td className={cn(styles.td, styles.tdGold)}>{f.graha(r.subLord)}</td>
                  <td className={styles.td}>{here ? <Chips>{here.map((x) => <Chip key={x} tone="teal">{x}</Chip>)}</Chips> : null}</td>
                </tr>
              )
            })}
          </Table>
        </div>
      </section>
    </div>
  )
}

// ── Ruling planets ────────────────────────────────────────────

function RulingPlanets({ kp, f }: { kp: KPAnalysis; f: Fmt }) {
  const { t } = f
  const rp = kp.rulingPlanets
  if (!rp) return <p className={styles.muted}>{t('none')}</p>
  const items: { key: string; value: GrahaId }[] = [
    { key: 'lagnaStarLord', value: rp.lagnaStarLord },
    { key: 'lagnaSignLord', value: rp.lagnaSignLord },
    { key: 'moonStarLord', value: rp.moonStarLord },
    { key: 'moonSignLord', value: rp.moonSignLord },
    { key: 'dayLord', value: rp.dayLord },
  ]
  return (
    <div className={cn(styles.grid, styles.gap85)}>
      <p className={styles.muted}>{t('rp.intro')}</p>
      <div className={cn(styles.grid, styles.gap65, styles.cols190)}>
        {items.map((it) => (
          <div key={it.key} className={styles.box}>
            <div className={styles.rpLabel}>{t(`rp.${it.key}`)}</div>
            <div className={styles.rpValue}>{f.graha(it.value)}</div>
          </div>
        ))}
      </div>
      <section className={styles.box}>
        <h3 className={styles.sectionTitle}>{t('rp.ordered')}</h3>
        <Grahas ids={rp.ordered} f={f} emphasise={rp.ordered} />
      </section>
      <section>
        <h3 className={styles.sectionTitle}>{t('rp.fruitfulTitle')}</h3>
        <div className={cn(styles.grid, styles.gap5, styles.cols200)}>
          {kp.houses.map((h) => (
            <div key={h.house} className={cn(styles.box, styles.fruitBox)}>
              <span className={cn(styles.bold, styles.fs8)} title={t(`themes.${h.house}`)}>{t('house', { n: h.house })}</span>
              <Grahas ids={h.fruitful} f={f} emphasise={h.fruitful} />
            </div>
          ))}
        </div>
      </section>
      <section className={cn(styles.box, styles.boxDashed)}>
        <h4 className={styles.verifyTitle}>{t('rp.verifyTitle')}</h4>
        <p className={styles.muted}>{t('rp.verifyText')}</p>
      </section>
    </div>
  )
}
