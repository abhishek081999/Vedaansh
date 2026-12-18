'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaMarriageEssentials.tsx
//  Prashna Essentials → Marriage (admins and power users, like all of
//  Essentials): a marriage query read for the cast chart. Verdict strip
//  (prospect tally, pace, married life, direction), then the engine's rule
//  groups, then the chapter's reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { directionLabel, readMarriage, marriageSections, type MarriageChart, type MarriageTone } from '@/lib/engine/prashnaMarriage'
import { isDayAt } from '@/features/prashna/prashnaChartInput'

const HARMONY_TONE = { harmonious: 'var(--teal)', mixed: 'var(--gold)', discordant: 'var(--rose)' } as const
const TONE: Record<MarriageTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const VERDICT_TONE = { likely: 'var(--teal)', doubtful: 'var(--gold)', unlikely: 'var(--rose)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

export function PrashnaMarriageEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.marriage')
  const { lang } = useLang()
  const sections = useMemo(() => marriageSections(lang), [lang])
  const [subject, setSubject] = useState<'male' | 'female'>('female')

  const input = useMemo<MarriageChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      ...(at ? { isDay: isDayAt(chart, at) } : {}),
      paksha: chart.panchang?.tithi?.paksha,
      subject,
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart, at, subject])
  const r = useMemo(() => (input ? readMarriage(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="marriage-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="marriage-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={{ ...tile, borderColor: VERDICT_TONE[r.prospect.verdict] }}>
                <div style={label}>{t('prospectLabel')}</div>
                <div style={{ ...value, color: VERDICT_TONE[r.prospect.verdict] }}>{t(`verdict.${r.prospect.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.prospect.for, con: r.prospect.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('paceLabel')}</div>
                <div style={value}>{t(`pace.${r.pace}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: HARMONY_TONE[r.harmony.verdict] }}>
                <div style={label}>{t('harmonyLabel')}</div>
                <div style={{ ...value, color: HARMONY_TONE[r.harmony.verdict] }}>{t(`harmony.${r.harmony.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.harmony.for, con: r.harmony.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('directionLabel')}</div>
                <div style={value}>{directionLabel(r.direction.dir, lang)}</div>
                <div style={sub}>{t(r.direction.from === 'arudha' ? 'fromArudha' : 'fromLagna')}</div>
              </div>
            </div>
            <label style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {t('subjectLabel')}
              <select value={subject} onChange={e => setSubject(e.target.value as 'male' | 'female')}>
                <option value="female">{t('subject.female')}</option>
                <option value="male">{t('subject.male')}</option>
              </select>
              <span style={sub}>{t('subjectHint')}</span>
            </label>
            <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
              {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
            </p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`marriage-${g.id}`} style={card}>
                <h3 id={`marriage-${g.id}`} style={h3}>{g.title}</h3>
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
          <section key={s.id} aria-labelledby={`marriage-ref-${s.id}`} style={card}>
            <h3 id={`marriage-ref-${s.id}`} style={h3}>{s.title}</h3>
            {s.rows && (
              <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(84px, max-content) 1fr', gap: '0.35rem 0.7rem', fontSize: 'var(--text-xs)', lineHeight: 1.5 }}>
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
