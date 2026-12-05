'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/VedicPrashnaPanel.tsx
//  Vedic praśna reading: significators, weighted factors, Tajika links, timing.
// ─────────────────────────────────────────────────────────────

import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { AlertTriangle, Clock, Home, Scale, Target } from 'lucide-react'
import type { VedicPolarity, VedicPrashnaReading } from '@/lib/engine/vedicPrashna'
import type { SatpanchasikaVerdict } from '@/lib/engine/satpanchasikaEngine'
import { grahaName, ordinal } from '@/lib/engine/satpanchasikaFacts'
import type { StabilityResult } from '@/lib/engine/prashnaStability'
import { Section, StabilitySection, approxDate } from './SatpanchasikaPanel'
import { PrashnaLagnaSignCard } from './PrashnaLagnaSignCard'
import { PrashnaHouseCovers } from './PrashnaHouseReference'
import { cn } from '@/lib/ui/cn'
import css from './VedicPrashnaPanel.module.css'

const VERDICT_CLASS: Record<SatpanchasikaVerdict, string> = {
  favourable: css.vFavourable,
  with_difficulty: css.vDifficulty,
  leans_unfavourable: css.vLeans,
  unfavourable: css.vUnfavourable,
  no_change: css.vNeutral,
  indication_only: css.vNeutral,
  insufficient: css.vMuted,
}

const POLARITY_CLASS: Record<VedicPolarity, string> = {
  favourable: css.pFavourable,
  unfavourable: css.pUnfavourable,
  mixed: css.pMixed,
  descriptive: css.pDescriptive,
}

const GROUPS = ['Significators', 'Their connection', 'Tajika', 'The Moon', 'The house'] as const

export function VedicPrashnaPanel({ reading: r, questionText, stability, askedOn, lagnaRashi, lagnaDegree }: {
  reading: VedicPrashnaReading
  questionText: string
  stability: StabilityResult | null
  askedOn?: string
  /** Praśna lagna sign (1–12) and degree inside it, for the sign-groups card */
  lagnaRashi?: number
  lagnaDegree?: number
}) {
  const tr = useTranslations('prashna.vedic')
  const tv = useTranslations('prashna.verdict')
  const tp = useTranslations('prashna.polarity')
  const th = useTranslations('prashna.houses')
  const { lang } = useLang()
  const s = r.significators
  const chips = [
    { label: tr('querist'), value: grahaName(s.lagnaLord) },
    { label: s.karyaViaMoon ? tr('matterMoon') : tr('matter', { ord: ordinal(s.karyaHouse) }), value: grahaName(s.karyaLord) },
    { label: tr('karaka'), value: grahaName(s.karaka) },
  ]
  return (
    <div className={css.root}>
      <div className={cn(css.verdict, VERDICT_CLASS[r.verdict])}>
        <div className={css.kicker}>{tr('kicker', { topic: r.topicLabel })}</div>
        <h2 className={css.headline}>{r.headline}</h2>
        {questionText && <p className={css.question}>&quot;{questionText}&quot;</p>}
        <div className={css.meta}>
          <span className={css.verdictLabel}>{tv(r.verdict)}</span>
          <span>{tr('clarity', { n: r.clarity })}</span>
          <span>{tr('weights', { for: r.weights.favourable.toFixed(1), against: r.weights.unfavourable.toFixed(1), mixed: r.weights.mixed.toFixed(1) })}</span>
        </div>
        <p className={css.strength}>
          {tr('strength', { source: r.strengthSource === 'shadbala' ? tr('shadbala') : tr('dignity') })}
        </p>
      </div>

      <div role="note" className={css.notice}>
        <AlertTriangle size={15} aria-hidden className={css.noticeIcon} />
        <div className={css.notices}>
          {r.notices.map(n => <span key={n}>{n}</span>)}
        </div>
      </div>

      <Section title={tr('significators')} Icon={Target} accent="teal">
        <div className={css.chips}>
          {chips.map(c => (
            <div key={c.label} className={css.chip}>
              <div className={css.chipLabel}>{c.label}</div>
              <div className={css.chipValue}>{c.value}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={th('coversTitle', { n: s.karyaHouse })} Icon={Home} accent="teal" defaultOpen={false}>
        <PrashnaHouseCovers house={s.karyaHouse} />
      </Section>

      {lagnaRashi ? <PrashnaLagnaSignCard lagnaRashi={lagnaRashi} lagnaDegree={lagnaDegree ?? 0} /> : null}

      <Section title={tr('factors', { n: r.factors.length })} Icon={Scale}>
        <div className={css.factorStack}>
          {GROUPS.map(group => {
            const items = r.factors.filter(x => x.group === group)
            if (!items.length) return null
            return (
              <div key={group} className={css.group}>
                <h3 className={css.groupTitle}>{tr(`group.${group}`)}</h3>
                {items.map(x => (
                  <div key={x.id} className={cn(css.factor, POLARITY_CLASS[x.polarity])}>
                    <div className={css.factorMain}>
                      <div className={css.factorTitle}>{x.title}</div>
                      <div className={css.factorDetail}>{x.detail}</div>
                    </div>
                    <div className={css.factorSide}>
                      <div className={css.polarity}>{tp(x.polarity === 'descriptive' ? 'note' : x.polarity)}</div>
                      {x.weight > 0 && <div className={css.weight}>{tr('weight', { n: x.weight.toFixed(1) })}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </Section>

      <Section title={tr('timing')} Icon={Clock} accent="amber">
        <div className={css.timingGrid}>
          {r.timing.map(t => (
            <div key={t.name} className={css.timing}>
              <div className={css.timingName}>{t.name}</div>
              <div className={css.timingValue}>{t.value}</div>
              {t.days !== undefined && askedOn && <div className={css.around}>{tr('around', { date: approxDate(askedOn, t.days, 'days', lang) ?? '' })}</div>}
              <div className={css.timingWork}>{t.working}</div>
            </div>
          ))}
        </div>
        <p className={css.separate}>{tr('separate')}</p>
      </Section>

      {stability && <StabilitySection stability={stability} />}
    </div>
  )
}
