'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaTravellerEssentials.tsx
//  Prashna Essentials → Traveller (admins and power users, like all of
//  Essentials): a traveller or missing person read for the cast chart.
//  Verdict strip (return tally, Lagna state, condition, timing), then the
//  engine's rule groups, then the chapter's reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { RELATION_HOUSE, readTraveller, travellerSections, type TravellerChart, type TravellerRelation, type TravellerTone } from '@/lib/engine/prashnaTraveller'
import { isDayAt } from '@/features/prashna/prashnaChartInput'

const CONDITION_TONE = { safe: 'var(--teal)', troubled: 'var(--gold)', danger: 'var(--rose)' } as const
const TONE: Record<TravellerTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const VERDICT_TONE = { likely: 'var(--teal)', doubtful: 'var(--gold)', unlikely: 'var(--rose)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: '0.88rem', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.72rem', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: '0.6rem', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: '0.66rem', color: 'var(--text-muted)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

export function PrashnaTravellerEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.traveller')
  const { lang } = useLang()
  const sections = useMemo(() => travellerSections(lang), [lang])
  const [relation, setRelation] = useState<TravellerRelation | ''>('')

  const input = useMemo<TravellerChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      ...(at ? { isDay: isDayAt(chart, at) } : {}),
      ...(relation ? { relation } : {}),
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart, at, relation])
  const r = useMemo(() => (input ? readTraveller(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="traveller-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="traveller-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={{ ...tile, borderColor: VERDICT_TONE[r.return.verdict] }}>
                <div style={label}>{t('returnLabel')}</div>
                <div style={{ ...value, color: VERDICT_TONE[r.return.verdict] }}>{t(`verdict.${r.return.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.return.for, con: r.return.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('stateLabel')}</div>
                <div style={value}>{t(`state.${r.lagnaState}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: CONDITION_TONE[r.condition] }}>
                <div style={label}>{t('conditionLabel')}</div>
                <div style={{ ...value, color: CONDITION_TONE[r.condition] }}>{t(`condition.${r.condition}`)}</div>
                {r.captivity && <div style={sub}>{t('captivity')}</div>}
              </div>
              <div style={tile}>
                <div style={label}>{t('timingLabel')}</div>
                <div style={value}>{r.timing.days != null ? t('days', { n: r.timing.days }) : '—'}</div>
                {r.timing.period && <div style={sub}>{t(r.timing.period.unit === 'weeks' ? 'orWeeks' : 'orMonths', { n: r.timing.period.n })}</div>}
              </div>
            </div>
            <label style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {t('relationLabel')}
              <select value={relation} onChange={e => setRelation(e.target.value as TravellerRelation | '')}>
                <option value="">{t('relationNone')}</option>
                {(Object.keys(RELATION_HOUSE) as TravellerRelation[]).map(k => <option key={k} value={k}>{t(`relation.${k}`)}</option>)}
              </select>
              <span style={sub}>{t('relationHint')}</span>
            </label>
            <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: '0.66rem' }}>
              {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
            </p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`traveller-${g.id}`} style={card}>
                <h3 id={`traveller-${g.id}`} style={h3}>{g.title}</h3>
                <ul style={{ ...ul, listStyle: 'none', paddingLeft: 0 }}>
                  {g.items.map(it => <li key={it.id}>{dot(TONE[it.tone ?? 'neutral'])}{it.text}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
        {sections.map(s => (
          <section key={s.id} aria-labelledby={`traveller-ref-${s.id}`} style={card}>
            <h3 id={`traveller-ref-${s.id}`} style={h3}>{s.title}</h3>
            {s.rows && (
              <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(84px, max-content) 1fr', gap: '0.35rem 0.7rem', fontSize: '0.72rem', lineHeight: 1.5 }}>
                {s.rows.map(row => (
                  <div key={row.term} style={{ display: 'contents' }}>
                    <dt style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.term}</dt>
                    <dd style={{ margin: 0, color: 'var(--text-secondary)' }}>{row.text}</dd>
                  </div>
                ))}
              </dl>
            )}
            {s.points && <ul style={ul}>{s.points.map(p => <li key={p}>{p}</li>)}</ul>}
          </section>
        ))}
      </div>
    </div>
  )
}
