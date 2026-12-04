'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/SatpanchasikaPanel.tsx
//  Ṣaṭpañcāśikā reading: verdict, fired rules, timing, lost-item details,
//  what was not evaluated, the 8-step method and interpretive decisions.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { RASHI_HI } from '@/i18n/jyotish'
import { RASHI_NAMES } from '@/types/astrology'
import {
  Activity, AlertTriangle, BookOpen, ChevronDown, ChevronRight, Clock, Compass, Copy, Info, ListChecks, Orbit, Scale,
  type LucideIcon,
} from 'lucide-react'
import {
  satpanchasikaInterpretiveNotes,
  satpanchasikaText,
  type FiredRule,
  type RulePolarity,
  type SatpanchasikaReading,
  type SatpanchasikaVerdict,
} from '@/lib/engine/satpanchasikaEngine'
import { getSatpanchasikaSloka } from '@/lib/engine/satpanchasikaSlokas'
import type { StabilityResult } from '@/lib/engine/prashnaStability'
import type { EngineLang } from '@/lib/engine/lang'
import { PrashnaLagnaSignCard } from './PrashnaLagnaSignCard'
import { satpanchasikaBookLost, type SatBookInput } from '@/lib/engine/satpanchasikaBook'
import { cn } from '@/lib/ui/cn'
import css from './SatpanchasikaPanel.module.css'

/** Verdict colours as values, for panels that still set them inline (VedicPrashnaPanel); the labels live in `prashna.verdict`. */
export const VERDICT_STYLE: Record<SatpanchasikaVerdict, { color: string }> = {
  favourable: { color: 'var(--teal)' },
  with_difficulty: { color: 'var(--gold)' },
  leans_unfavourable: { color: 'var(--amber)' },
  unfavourable: { color: 'var(--rose)' },
  no_change: { color: 'var(--text-secondary)' },
  indication_only: { color: 'var(--text-secondary)' },
  insufficient: { color: 'var(--text-muted)' },
}

/** The same verdict colours as classes (each sets --vc). */
const VERDICT_CLASS: Record<SatpanchasikaVerdict, string> = {
  favourable: css.vFavourable,
  with_difficulty: css.vDifficulty,
  leans_unfavourable: css.vLeans,
  unfavourable: css.vUnfavourable,
  no_change: css.vNeutral,
  indication_only: css.vNeutral,
  insufficient: css.vMuted,
}

/** Each class sets --pc. */
const POLARITY_CLASS: Record<RulePolarity, string> = {
  favourable: css.pFavourable,
  unfavourable: css.pUnfavourable,
  mixed: css.pMixed,
  no_change: css.pNeutral,
  descriptive: css.pNeutral,
}

export type SectionAccent = 'gold' | 'teal' | 'amber' | 'muted'
const ACCENT_CLASS: Record<SectionAccent, string> = { gold: css.aGold, teal: css.aTeal, amber: css.aAmber, muted: css.aMuted }

export function Section({ title, Icon, accent = 'gold', defaultOpen = true, children }: {
  title: string
  Icon: LucideIcon
  accent?: SectionAccent
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const Chevron = open ? ChevronDown : ChevronRight
  return (
    <section className={cn(css.section, ACCENT_CLASS[accent])}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className={css.sectionBtn}
      >
        <Icon size={15} aria-hidden className={css.shrink} />
        <span className={css.sectionTitle}>{title}</span>
        <Chevron size={15} aria-hidden className={css.chevron} />
      </button>
      {open && <div className={css.sectionBody}>{children}</div>}
    </section>
  )
}

export function SlokaText({ id }: { id: string }) {
  const tr = useTranslations('prashna.sat')
  const { lang } = useLang()
  const sloka = getSatpanchasikaSloka(id, lang)
  if (!sloka) return null
  return (
    <div className={css.sloka}>
      <p lang="sa" className={css.sanskrit}>{sloka.sanskrit}</p>
      <p className={css.meaning}>{sloka.meaning}</p>
      {sloka.checkAgainstPrint && (
        <p className={css.faint}>{tr('faint')}</p>
      )}
    </div>
  )
}

function RuleRow({ rule }: { rule: FiredRule }) {
  const tr = useTranslations('prashna.sat')
  const tp = useTranslations('prashna.polarity')
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronDown : ChevronRight
  return (
    <div className={cn(css.rule, POLARITY_CLASS[rule.polarity])}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className={css.ruleBtn}
      >
        <span className={css.ruleId}>{rule.slokaId}</span>
        <span className={css.ruleMain}>
          <span className={css.ruleStatement}>{rule.statement}</span>
          <span className={css.ruleFacts}>{rule.facts.join(' · ')}</span>
        </span>
        <span className={css.ruleSide}>
          <span className={css.rulePolarity}>{tp(rule.polarity)}</span>
          {rule.weight > 0 && <span className={css.ruleWeight}>{tr('weight', { n: rule.weight.toFixed(1) })}</span>}
        </span>
        <Chevron size={14} aria-hidden className={css.ruleChevron} />
      </button>
      {open && (
        <div className={css.ruleBody}>
          <SlokaText id={rule.slokaId} />
          <p className={css.small}>
            {tr('weightMath', { label: rule.label, base: rule.baseWeight, strength: rule.strengthFactor, repeat: rule.repeated ? tr('repeated') : '' })}
          </p>
        </div>
      )}
    </div>
  )
}

function DetailRow({ label, value, working }: { label: string; value: string; working: string }) {
  return (
    <div className={css.detail}>
      <div className={css.detailHead}>
        <span className={css.detailLabel}>{label}</span>
        <span className={css.detailValue}>{value}</span>
      </div>
      <div className={css.detailWorking}>{working}</div>
    </div>
  )
}

function readingAsText(
  r: SatpanchasikaReading,
  question: string,
  tr: (key: string, values?: Record<string, string | number>) => string,
  tp: (key: string) => string,
  lang: EngineLang,
): string {
  return [
    tr('copyHead'),
    question ? tr('copyQuestion', { q: question }) : '',
    tr('copyType', { type: r.questionLabel }),
    tr('copyReading', { headline: r.headline }),
    '',
    tr('copyRules'),
    ...r.fired.map(x => `${x.slokaId} [${tp(x.polarity)}, ${x.weight}] ${x.statement} (${x.facts.join('; ')})`),
    '',
    r.timing.length ? tr('copyTiming') : '',
    ...r.timing.map(t => `${t.slokas} ${t.name}: ${t.value ?? '-'} ${t.unit === 'event' ? '' : satpanchasikaText(t.unit, lang)}. ${t.working}`),
    '',
    ...r.notices,
  ].filter((line, i, all) => line !== '' || all[i - 1] !== '').join('\n')
}

/** Calendar date a span after the question (yyyy-MM-dd), with no timezone drift. */
export function approxDate(askedOn: string, value: number, unit: 'months' | 'days' | 'event', lang: EngineLang = 'en'): string | null {
  const [y, m, d] = askedOn.split('-').map(Number)
  if (!y || !m || !d || unit === 'event') return null
  const date = unit === 'months' ? new Date(Date.UTC(y, m - 1 + value, d)) : new Date(Date.UTC(y, m - 1, d + value))
  return date.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function StabilitySection({ stability }: { stability: StabilityResult }) {
  const tr = useTranslations('prashna.sat')
  const { lang } = useLang()
  const sign = (n: StabilityResult['points'][number]['lagnaRashi']) => (lang === 'hi' ? RASHI_HI[n] : RASHI_NAMES[n])
  return (
    <Section title={stability.stable ? tr('stable') : tr('unstable')} Icon={Activity} accent={stability.stable ? 'teal' : 'amber'}>
      <p className={css.lead}>
        {stability.changesWithin === null ? tr('stableSummary') : tr('unstableSummary', { min: stability.changesWithin })}
      </p>
      <div className={css.points}>
        {stability.points.map(p => (
          <div key={p.offsetDegrees} className={cn(css.point, p.changed && css.pointChanged)}>
            <div className={css.pointLabel}>{tr('aboutMin', { sign: p.approxMinutes > 0 ? '+' : '', min: p.approxMinutes, lagna: `${sign(p.lagnaRashi)} ${p.lagnaDegree.toFixed(1)}°` })}</div>
            <div className={css.pointVerdict}>{p.verdict}</div>
          </div>
        ))}
      </div>
    </Section>
  )
}

function PlanetTable({ reading }: { reading: SatpanchasikaReading }) {
  const tr = useTranslations('prashna.sat')
  const { lang } = useLang()
  return (
    <Section title={tr('planets')} Icon={Orbit} defaultOpen={false}>
      <div className={css.scroll}>
        <table className={css.table}>
          <thead>
            <tr className={css.headRow}>
              {[tr('colPlanet'), tr('colHouse'), tr('colSign'), tr('colNav'), tr('colNature'), tr('colStrength')].map(h => (
                <th key={h} className={css.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reading.planets.map(p => (
              <tr key={p.id} className={css.row}>
                <td className={cn(css.td, css.tdName)}>{p.name}{p.retrograde ? tr('retro') : ''}</td>
                <td className={css.td}>{p.house}</td>
                <td className={css.td}>{p.sign}</td>
                <td className={css.td}>{p.navamsa}</td>
                <td className={cn(css.td, p.nature === 'Benefic' ? css.cTeal : css.cRose)} title={p.natureReason}>{satpanchasikaText(p.nature, lang)}</td>
                <td className={cn(css.td, css.nowrap)}>{p.strength.toFixed(2)}{p.isStrongest ? tr('strongest') : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}

export function SatpanchasikaPanel({ reading: r, questionText, stability, askedOn, lagnaRashi, lagnaDegree, book }: { reading: SatpanchasikaReading; questionText: string; stability?: StabilityResult | null; askedOn?: string; lagnaRashi?: number; lagnaDegree?: number; book?: SatBookInput }) {
  const tr = useTranslations('prashna.sat')
  const tv = useTranslations('prashna.verdict')
  const tp = useTranslations('prashna.polarity')
  const { lang } = useLang()
  const [copied, setCopied] = useState(false)
  const bookLost = useMemo(() => (r.lostItem && book ? satpanchasikaBookLost(book, lang) : []), [r.lostItem, book, lang])
  const showClarity = r.verdict !== 'indication_only' && r.verdict !== 'insufficient'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(readingAsText(r, questionText, tr, tp, lang))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable */ }
  }

  return (
    <div className={css.root}>
      {/* Verdict */}
      <div className={cn(css.verdict, VERDICT_CLASS[r.verdict])}>
        <div className={css.kicker}>{tr('kicker', { topic: r.questionLabel })}</div>
        <h2 className={css.headline}>{r.headline}</h2>
        {questionText && <p className={css.question}>&quot;{questionText}&quot;</p>}
        <div className={css.meta}>
          <span className={css.verdictLabel}>{tv(r.verdict)}</span>
          {showClarity && <span>{tr('clarity', { n: r.clarity })}</span>}
          {r.verdict !== 'indication_only' && (
            <span>{tr('weights', { for: r.weights.favourable.toFixed(1), against: r.weights.unfavourable.toFixed(1), mixed: r.weights.mixed.toFixed(1), still: r.weights.noChange.toFixed(1) })}</span>
          )}
        </div>
        <p className={css.strength}>
          {tr('strength', { source: r.strengthSource === 'shadbala' ? tr('shadbala') : tr('dignity') })}
        </p>
      </div>

      {/* Notices */}
      <div role="note" className={css.notice}>
        <AlertTriangle size={15} aria-hidden className={css.noticeIcon} />
        <div className={css.notices}>
          {r.notices.map(n => <span key={n}>{n}</span>)}
        </div>
      </div>

      {lagnaRashi ? <PrashnaLagnaSignCard lagnaRashi={lagnaRashi} lagnaDegree={lagnaDegree ?? 0} /> : null}

      {/* Rules that fired */}
      <Section title={tr('fired', { n: r.fired.length })} Icon={Scale}>
        {r.fired.length === 0 ? (
          <p className={css.none}>{tr('noneFired')}</p>
        ) : (
          <div className={css.stack}>
            {r.fired.map(rule => <RuleRow key={rule.ruleId} rule={rule} />)}
          </div>
        )}
        <p className={css.foot}>
          {tr('firedFoot', { n: r.notFiredCount, rules: r.notFiredCount === 1 ? tr('rule') : tr('rules') })}
        </p>
      </Section>

      {/* Timing */}
      <Section title={tr('timing')} Icon={Clock} accent="amber">
        {r.timingNote ? (
          <p className={css.timingNote}>{r.timingNote}</p>
        ) : (
          <>
            <div className={css.timingGrid}>
              {r.timing.map(t => {
                const date = t.status === 'computed' && t.value !== null && askedOn ? approxDate(askedOn, t.value, t.unit, lang) : null
                return (
                  <div key={t.id} className={css.timing}>
                    <div className={css.timingHead}>
                      <span className={css.timingName}>{t.name} · {t.slokas}</span>
                      <span className={cn(css.basis, t.basis === 'text' ? css.cTeal : css.cAmber)}>{t.basis === 'text' ? tr('fromText') : tr('adapted')}</span>
                    </div>
                    <div className={cn(css.timingValue, t.status !== 'computed' && css.timingVoid)}>
                      {t.status === 'computed' ? (t.value === 0 ? tr('now') : `${t.value} ${satpanchasikaText(t.unit, lang)}`) : t.status === 'event' ? tr('onEvent') : tr('void')}
                    </div>
                    {date && <div className={css.around}>{tr('around', { date })}</div>}
                    <div className={css.timingWork}>{t.purpose}{lang === 'hi' ? '। ' : '. '}{t.working}</div>
                  </div>
                )
              })}
            </div>
            <p className={css.foot}>{tr('timingFoot')}</p>
          </>
        )}
        {r.paceNotes.length > 0 && <p className={css.pace}>{r.paceNotes.join(' ')}</p>}
        {r.timingCaveat && <p className={css.caveat}>{r.timingCaveat}</p>}
      </Section>

      {/* Lost item */}
      {r.lostItem && (
        <Section title={tr('lost')} Icon={Compass} accent="teal">
          <DetailRow label={tr('what')} value={satpanchasikaText(r.lostItem.object.kind, lang)} working={r.lostItem.object.working + (r.lostItem.objectBy16 ? tr('also', { text: r.lostItem.objectBy16 }) : '')} />
          <DetailRow label={tr('whoHas')} value={r.lostItem.whoHolds.value} working={r.lostItem.whoHolds.working} />
          <DetailRow label={tr('where')} value={r.lostItem.where.place} working={r.lostItem.where.working} />
          <DetailRow label={tr('direction')} value={r.lostItem.direction.value} working={r.lostItem.direction.working} />
          <DetailRow label={tr('distance')} value={`${r.lostItem.distance.steps} ${r.lostItem.distance.steps === 1 ? tr('step') : tr('steps')}`} working={r.lostItem.distance.working} />
          <DetailRow label={tr('whenLost')} value={satpanchasikaText(r.lostItem.whenLost.value, lang)} working={r.lostItem.whenLost.working} />
          <DetailRow label={tr('age')} value={r.lostItem.personAge.value} working={r.lostItem.personAge.working} />
          {bookLost.length > 0 && (
            <>
              <div className={css.bookAdds}>{tr('bookAdds')}</div>
              {bookLost.map(b => <DetailRow key={b.id} label={b.label} value={b.value} working={b.working} />)}
            </>
          )}
        </Section>
      )}

      {stability && <StabilitySection stability={stability} />}

      <PlanetTable reading={r} />

      {/* Subject */}
      <Section key={r.question} title={tr('concernsTitle')} Icon={Info} defaultOpen={['whom', 'object_class', 'person_age'].includes(r.question)}>
        <DetailRow label={tr('concerns')} value={r.subject.concerns} working={r.subject.concernsWorking} />
        <DetailRow label={tr('class')} value={r.subject.classBy17} working={r.subject.classBy16 ? tr('classAlso', { text: r.subject.classBy16 }) : tr('classOnly')} />
        {r.subject.navamsaRelation && <p className={css.subjectNote}>{r.subject.navamsaRelation}</p>}
        {r.subject.personAge && <p className={css.subjectNote}>{r.subject.personAge}</p>}
      </Section>

      {/* Not evaluated */}
      <Section title={tr('notEvaluated', { n: r.notEvaluated.length })} Icon={AlertTriangle} accent="muted" defaultOpen={false}>
        <div className={css.stack}>
          {r.notEvaluated.map(n => (
            <div key={n.ruleId} className={css.textLine}>
              <strong className={css.cGold}>{n.slokaId}</strong> {n.label}: {n.reason}
            </div>
          ))}
        </div>
      </Section>

      {/* Method */}
      <Section title={tr('method')} Icon={ListChecks} defaultOpen={false}>
        <ol className={css.steps}>
          {r.steps.map(s => (
            <li key={s.step} className={css.step}>
              <span className={css.stepNum}>{s.step}</span>
              <div className={css.minZero}>
                <div className={css.stepTitle}>{s.title} <span className={css.stepSlokas}>({s.slokas})</span></div>
                <div className={css.stepSummary}>{s.summary}</div>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* Decisions */}
      <Section title={tr('interpreted')} Icon={BookOpen} accent="muted" defaultOpen={false}>
        <div className={css.stack}>
          {satpanchasikaInterpretiveNotes(lang).map(n => (
            <div key={n.note} className={css.textLine}>
              <strong className={css.cGold}>{n.slokas}</strong> {n.note}
            </div>
          ))}
        </div>
      </Section>

      <button type="button" className={cn('btn btn-ghost btn-sm', css.copy)} onClick={copy}>
        <Copy size={13} aria-hidden /> {copied ? tr('copied') : tr('copy')}
      </button>
    </div>
  )
}
