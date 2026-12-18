'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaProfessionEssentials.tsx
//  Prashna Essentials → Profession (admins and power users, like all of
//  Essentials): employment / business read for the cast chart. Verdict
//  strip, then the engine's rule groups, then the reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { directionLabel } from '@/lib/engine/prashnaMarriage'
import { readProfession, professionSections, type ProfessionChart, type ProfessionTone } from '@/lib/engine/prashnaProfession'

const TONE: Record<ProfessionTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const VERDICT_TONE = { likely: 'var(--teal)', doubtful: 'var(--gold)', unlikely: 'var(--rose)' } as const
const PROMO_TONE = { quick: 'var(--teal)', delayed: 'var(--gold)', denied: 'var(--rose)', open: 'var(--text-secondary)' } as const
const XFER_TONE = { likely: 'var(--teal)', cancelled: 'var(--gold)', none: 'var(--text-secondary)', mixed: 'var(--gold)' } as const
const CHANGE_TONE = { stick: 'var(--teal)', switch: 'var(--gold)', open: 'var(--text-secondary)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

export function PrashnaProfessionEssentials({ chart }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.profession')
  const { lang } = useLang()
  const sections = useMemo(() => professionSections(lang), [lang])

  const input = useMemo<ProfessionChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    const d10 = chart.vargas?.D10
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
      ...(d10 ? { d10: Object.fromEntries(d10.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
      ...(chart.vargaLagnas?.D10 != null ? { d10Asc: chart.vargaLagnas.D10 as Rashi } : {}),
    }
  }, [chart])
  const r = useMemo(() => (input ? readProfession(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="profession-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="profession-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={{ ...tile, borderColor: VERDICT_TONE[r.getting.verdict] }}>
                <div style={label}>{t('gettingLabel')}</div>
                <div style={{ ...value, color: VERDICT_TONE[r.getting.verdict] }}>{t(`verdict.${r.getting.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.getting.for, con: r.getting.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('tenureLabel')}</div>
                <div style={value}>{t(`tenure.${r.tenure}`)}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('placeLabel')}</div>
                <div style={value}>{t(`place.${r.place.kind}`)}</div>
                {r.place.direction && <div style={sub}>{directionLabel(r.place.direction, lang)}{r.place.postingChange ? ` · ${t('postingChange')}` : ''}</div>}
              </div>
              <div style={{ ...tile, borderColor: PROMO_TONE[r.promotion] }}>
                <div style={label}>{t('promotionLabel')}</div>
                <div style={{ ...value, color: PROMO_TONE[r.promotion] }}>{t(`promotion.${r.promotion}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: XFER_TONE[r.transfer] }}>
                <div style={label}>{t('transferLabel')}</div>
                <div style={{ ...value, color: XFER_TONE[r.transfer] }}>{t(`transfer.${r.transfer}`)}</div>
              </div>
              <div style={{ ...tile, borderColor: CHANGE_TONE[r.change] }}>
                <div style={label}>{t('changeLabel')}</div>
                <div style={{ ...value, color: CHANGE_TONE[r.change] }}>{t(`change.${r.change}`)}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('typeLabel')}</div>
                <div style={value}>{t(`type.${r.typeElement}`)}</div>
                <div style={sub}>{r.typeHint}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('statusLabel')}</div>
                <div style={value}>{t(`status.${r.status}`)}</div>
              </div>
            </div>
            <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
              {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
            </p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`profession-${g.id}`} style={card}>
                <h3 id={`profession-${g.id}`} style={h3}>{g.title}</h3>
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
          <section key={s.id} aria-labelledby={`profession-ref-${s.id}`} style={card}>
            <h3 id={`profession-ref-${s.id}`} style={h3}>{s.title}</h3>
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
