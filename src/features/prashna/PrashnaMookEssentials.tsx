'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaMookEssentials.tsx
//  Prashna Essentials → Mook: the silent question (dhatu / mula / jeeva,
//  the house of the matter, the person, how many, pleasant or not) and
//  the mushti (closed fist) article, read for the cast chart, with the
//  chapter's reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import { cn } from '@/lib/ui/cn'
import css from './PrashnaMookEssentials.module.css'
import { kindLabel, mookSections, readMook, readMushti, type MookChart, type MookKind, type MookTone } from '@/lib/engine/prashnaMook'

const TONE: Record<MookTone, string> = { good: css.good, mixed: css.mixed, bad: css.bad, neutral: css.neutral }
const KIND_TONE: Record<MookKind | 'mixed', string> = { dhatu: css.dhatu, mula: css.mula, jeeva: css.jeeva, mixed: css.kindMixed }

const dot = (tone: string) => <span aria-hidden className={cn(css.dot, tone)} />

export function PrashnaMookEssentials({ chart }: { chart?: ChartOutput | null }) {
  const t = useTranslations('prashna.m1.essentials.mook')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const name = (g: GrahaId) => (hi ? GRAHA_HI[g] : GRAHA_NAMES[g])
  const sections = useMemo(() => mookSections(lang), [lang])

  const input = useMemo<MookChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart])
  const mook = useMemo(() => (input ? readMook(input, lang) : null), [input, lang])
  const mushti = useMemo(() => (input ? readMushti(input, lang) : null), [input, lang])
  const lead = mook ? (Object.entries(mook.tally) as [MookKind, number][]).sort((a, b) => b[1] - a[1]) : []

  return (
    <div className={css.root}>
      {!mook || !mushti ? (
        <section className={css.card}><p className={css.small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="mook-summary" className={cn(css.card, css.summary)}>
            <h3 id="mook-summary" className={css.h3}>{t('summaryTitle')}</h3>
            <div className={css.stats}>
              <div className={css.stat}>
                <div className={css.statLabel}>{t('kindVotes')}</div>
                {lead.map(([k, n]) => (
                  <div key={k} className={css.statLine}>{dot(KIND_TONE[k])}<strong className={css.strong}>{n}</strong> · {kindLabel(k, lang)}</div>
                ))}
              </div>
              <div className={css.stat}>
                <div className={css.statLabel}>{t('houseVotes')}</div>
                {mook.houses.map(h => (
                  <div key={h.house} className={css.statLine}><strong className={css.strong}>{t('houseN', { n: h.house })}</strong> · {h.topic} <span className={css.votes}>({t('votes', { n: h.votes })})</span></div>
                ))}
              </div>
              <div className={css.stat}>
                <div className={css.statLabel}>{t('strongest')}</div>
                <div className={css.strongest}>{name(mook.strongest)}</div>
              </div>
            </div>
            <p className={cn(css.small, css.note)}>{t('summaryNote')}</p>
          </section>

          <div className={css.grid}>
            {mook.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`mook-${g.id}`} className={css.card}>
                <h3 id={`mook-${g.id}`} className={css.h3}>{g.title}</h3>
                <ul className={cn(css.ul, css.bare)}>
                  {g.items.map(it => (
                    <li key={it.id}>{dot(it.kind ? KIND_TONE[it.kind] : TONE[it.tone ?? 'neutral'])}{it.text}</li>
                  ))}
                </ul>
              </section>
            ))}
            <section aria-labelledby="mook-mushti" className={css.card}>
              <h3 id="mook-mushti" className={css.h3}>{t('mushtiTitle')}</h3>
              <p className={css.small}>
                {mushti.kendraStrong.length
                  ? t('kendraStrong', { list: mushti.kendraStrong.map(name).join(', ') })
                  : t('kendraNone')}
              </p>
              <dl className={cn(css.dl, css.schools)}>
                {mushti.schools.map(s => (
                  <div key={s.school} className={css.pair}>
                    <dt className={css.dt}>{s.name}</dt>
                    <dd className={css.dd}>{s.kind ? kindLabel(s.kind, lang) : '—'}</dd>
                  </div>
                ))}
              </dl>
              {mushti.items.length > 0 && (
                <ul className={cn(css.ul, css.bare)}>
                  {mushti.items.map(it => <li key={it.id}>{dot(it.kind ? KIND_TONE[it.kind] : css.muted)}{it.text}</li>)}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <div className={css.grid}>
        {sections.map(s => (
          <section key={s.id} aria-labelledby={`mook-ref-${s.id}`} className={css.card}>
            <h3 id={`mook-ref-${s.id}`} className={css.h3}>{s.title}</h3>
            {s.intro && <p className={css.small}>{s.intro}</p>}
            {s.rows && (
              <dl className={cn(css.dl, css.terms)}>
                {s.rows.map(r => (
                  <div key={r.term} className={css.pair}>
                    <dt className={css.dt}>{r.term}</dt>
                    <dd className={css.dd}>{r.text}</dd>
                  </div>
                ))}
              </dl>
            )}
            {s.points && <ul className={css.ul}>{s.points.map(p => <li key={p}>{p}</li>)}</ul>}
          </section>
        ))}
      </div>
    </div>
  )
}
