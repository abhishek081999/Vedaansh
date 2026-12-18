'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaTheftEssentials.tsx
//  Prashna Essentials → Theft (admins and power users, like all of Essentials):
//  chora praśna read for the cast chart. Verdict strip (stolen or
//  misplaced, recovery tally, chorgraha, thieves, sex), then the
//  engine's rule groups, then the chapter's reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { readTheft, theftSections, type TheftChart, type TheftTone } from '@/lib/engine/prashnaTheft'
import { isDayAt } from '@/features/prashna/prashnaChartInput'

const TONE: Record<TheftTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const VERDICT_TONE = { likely: 'var(--teal)', doubtful: 'var(--gold)', unlikely: 'var(--rose)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

export function PrashnaTheftEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.theft')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const name = (g: GrahaId) => (hi ? GRAHA_HI[g] : GRAHA_NAMES[g])
  const sign = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const sections = useMemo(() => theftSections(lang), [lang])

  const input = useMemo<TheftChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      latitude: chart.meta.latitude,
      ...(at ? { isDay: isDayAt(chart, at) } : {}),
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart, at])
  const r = useMemo(() => (input ? readTheft(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="theft-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="theft-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={tile}>
                <div style={label}>{t('statusLabel')}</div>
                <div style={value}>{t(`status.${r.status}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: VERDICT_TONE[r.recovery.verdict] }}>
                <div style={label}>{t('recoveryLabel')}</div>
                <div style={{ ...value, color: VERDICT_TONE[r.recovery.verdict] }}>{t(`verdict.${r.recovery.verdict}`)}</div>
                <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>
                  {r.recovery.lostForever ? t('lostForever') : t('tally', { pro: r.recovery.for, con: r.recovery.against })}
                </div>
              </div>
              <div style={tile}>
                <div style={label}>{t('chorgrahaLabel')}</div>
                <div style={{ ...value, color: 'var(--text-gold)' }}>{name(r.chorgraha)}</div>
                <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>{r.chorgrahas.map(name).join(', ')}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('thiefLabel')}</div>
                <div style={value}>{t(`thieves.${r.thieves}`)}</div>
                <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>{t(`sex.${r.sex}`)} · {t('navLagna', { sign: sign(r.navLagna) })}</div>
              </div>
            </div>
            <p style={{ ...small, color: 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>{t('summaryNote', { n: r.theftSigns })}</p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`theft-${g.id}`} style={card}>
                <h3 id={`theft-${g.id}`} style={h3}>{g.title}</h3>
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
          <section key={s.id} aria-labelledby={`theft-ref-${s.id}`} style={card}>
            <h3 id={`theft-ref-${s.id}`} style={h3}>{s.title}</h3>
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
