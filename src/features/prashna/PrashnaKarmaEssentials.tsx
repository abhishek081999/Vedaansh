'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaKarmaEssentials.tsx
//  Prashna Essentials → Karma (admins and power users): past karmas,
//  badha and spirits for the cast chart.
// ─────────────────────────────────────────────────────────────

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { readKarma, karmaSections, type KarmaChart, type KarmaTone } from '@/lib/engine/prashnaKarma'

const TONE: Record<KarmaTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const PAST_TONE = { evil: 'var(--rose)', good: 'var(--teal)', mixed: 'var(--gold)', unclear: 'var(--text-secondary)' } as const
const FIRM_TONE = { dridha: 'var(--rose)', adridha: 'var(--gold)', mixed: 'var(--gold)', unclear: 'var(--text-secondary)' } as const
const BADHA_TONE = { present: 'var(--rose)', none: 'var(--teal)', unclear: 'var(--text-secondary)' } as const
const KIND_TONE = { dharma: 'var(--rose)', drishti: 'var(--gold)', sarpa: 'var(--rose)', preta: 'var(--rose)', mixed: 'var(--gold)', none: 'var(--teal)' } as const
const REM_TONE = { easy: 'var(--teal)', hard: 'var(--gold)', impossible: 'var(--rose)', open: 'var(--text-secondary)' } as const
const AFTER_TONE = { heaven: 'var(--teal)', hell: 'var(--rose)', open: 'var(--text-secondary)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

export function PrashnaKarmaEssentials({ chart }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.karma')
  const { lang } = useLang()
  const sections = useMemo(() => karmaSections(lang), [lang])

  const input = useMemo<KarmaChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    const mandi = chart.upagrahas?.Maandi ?? chart.upagrahas?.Gulika
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      ...(mandi ? { mandiLon: mandi.lonSidereal } : {}),
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart])
  const r = useMemo(() => (input ? readKarma(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="karma-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="karma-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={{ ...tile, borderColor: PAST_TONE[r.pastKarma] }}>
                <div style={label}>{t('pastLabel')}</div>
                <div style={{ ...value, color: PAST_TONE[r.pastKarma] }}>{t(`past.${r.pastKarma}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: FIRM_TONE[r.firmness] }}>
                <div style={label}>{t('firmnessLabel')}</div>
                <div style={{ ...value, color: FIRM_TONE[r.firmness] }}>{t(`firmness.${r.firmness}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: BADHA_TONE[r.badha] }}>
                <div style={label}>{t('badhaLabel')}</div>
                <div style={{ ...value, color: BADHA_TONE[r.badha] }}>{t(`badha.${r.badha}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: KIND_TONE[r.badhaKind] }}>
                <div style={label}>{t('kindLabel')}</div>
                <div style={{ ...value, color: KIND_TONE[r.badhaKind] }}>{t(`kind.${r.badhaKind}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: REM_TONE[r.removal] }}>
                <div style={label}>{t('removalLabel')}</div>
                <div style={{ ...value, color: REM_TONE[r.removal] }}>{t(`removal.${r.removal}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: AFTER_TONE[r.afterlife] }}>
                <div style={label}>{t('afterlifeLabel')}</div>
                <div style={{ ...value, color: AFTER_TONE[r.afterlife] }}>{t(`afterlife.${r.afterlife}`)}</div>
              </div>
            </div>
            <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
              {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
            </p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`karma-${g.id}`} style={card}>
                <h3 id={`karma-${g.id}`} style={h3}>{g.title}</h3>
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
          <section key={s.id} aria-labelledby={`karma-ref-${s.id}`} style={card}>
            <h3 id={`karma-ref-${s.id}`} style={h3}>{s.title}</h3>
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
