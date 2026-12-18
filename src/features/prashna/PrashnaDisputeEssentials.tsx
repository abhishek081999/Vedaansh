'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaDisputeEssentials.tsx
//  Prashna Essentials → Dispute (admins and power users): fights,
//  litigations and competitions for the cast chart.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { readDispute, disputeSections, type DisputeChart, type DisputeTone } from '@/lib/engine/prashnaDispute'

const TONE: Record<DisputeTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const WIN_TONE = { querist: 'var(--teal)', opponent: 'var(--rose)', drawn: 'var(--gold)', unclear: 'var(--text-secondary)' } as const
const COMP_TONE = { likely: 'var(--teal)', unlikely: 'var(--rose)', open: 'var(--text-secondary)' } as const
const HEAR_TONE = { continues: 'var(--gold)', concludes: 'var(--teal)', mixed: 'var(--gold)' } as const
const INT_TONE = { good: 'var(--teal)', bad: 'var(--rose)', unclear: 'var(--text-secondary)' } as const
const JUDGE_TONE = { fair: 'var(--teal)', severe: 'var(--rose)', unfair: 'var(--rose)', mixed: 'var(--gold)', open: 'var(--text-secondary)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

export function PrashnaDisputeEssentials({ chart }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.dispute')
  const { lang } = useLang()
  const sections = useMemo(() => disputeSections(lang), [lang])
  const [role, setRole] = useState<'plaintiff' | 'defendant' | ''>('')

  const input = useMemo<DisputeChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      ...(role ? { role } : {}),
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart, role])
  const r = useMemo(() => (input ? readDispute(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="dispute-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="dispute-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={{ ...tile, borderColor: WIN_TONE[r.winner.verdict] }}>
                <div style={label}>{t('winnerLabel')}</div>
                <div style={{ ...value, color: WIN_TONE[r.winner.verdict] }}>{t(`winner.${r.winner.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.winner.for, con: r.winner.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('arrivalLabel')}</div>
                <div style={value}>{t(`arrival.${r.arrival}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: COMP_TONE[r.compromise] }}>
                <div style={label}>{t('compromiseLabel')}</div>
                <div style={{ ...value, color: COMP_TONE[r.compromise] }}>{t(`compromise.${r.compromise}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: HEAR_TONE[r.hearing] }}>
                <div style={label}>{t('hearingLabel')}</div>
                <div style={{ ...value, color: HEAR_TONE[r.hearing] }}>{t(`hearing.${r.hearing}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: INT_TONE[r.intention] }}>
                <div style={label}>{t('intentionLabel')}</div>
                <div style={{ ...value, color: INT_TONE[r.intention] }}>{t(`intention.${r.intention}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: JUDGE_TONE[r.judgement] }}>
                <div style={label}>{t('judgementLabel')}</div>
                <div style={{ ...value, color: JUDGE_TONE[r.judgement] }}>{t(`judgement.${r.judgement}`)}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('roleLabel')}</div>
                <div style={value}>{t(`role.${r.role}`)}</div>
                {r.conflict && <div style={sub}>{t('conflict')}</div>}
              </div>
            </div>
            <label style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {t('roleSelect')}
              <select value={role} onChange={e => setRole(e.target.value as 'plaintiff' | 'defendant' | '')}>
                <option value="">{t('roleAuto')}</option>
                <option value="plaintiff">{t('role.plaintiff')}</option>
                <option value="defendant">{t('role.defendant')}</option>
              </select>
              <span style={sub}>{t('roleHint')}</span>
            </label>
            <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
              {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
            </p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`dispute-${g.id}`} style={card}>
                <h3 id={`dispute-${g.id}`} style={h3}>{g.title}</h3>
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
          <section key={s.id} aria-labelledby={`dispute-ref-${s.id}`} style={card}>
            <h3 id={`dispute-ref-${s.id}`} style={h3}>{s.title}</h3>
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
