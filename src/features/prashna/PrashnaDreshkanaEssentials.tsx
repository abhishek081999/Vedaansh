'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaDreshkanaEssentials.tsx
//  Prashna Essentials → Dreshkana (admins and power users, like all of
//  Essentials): the rising dreshkana's picture under the chapter's eight
//  headings, how its lord and occupants bend it, the cross-check with the
//  theft reading, and a 36-cell browser to read any dreshkana.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { dreshkanaSections, dreshkanaView, readDreshkana, type DreshkanaChart, type DreshkanaTone, type DreshkanaView } from '@/lib/engine/prashnaDreshkana'
import { isDayAt } from '@/features/prashna/prashnaChartInput'

const TONE: Record<DreshkanaTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const CLARITY_TONE = { clear: 'var(--teal)', mixed: 'var(--gold)', distorted: 'var(--rose)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

function Picture({ v, heading, lordText }: { v: DreshkanaView; heading: string; lordText: string }) {
  return (
    <section aria-label={heading} style={{ ...card, borderColor: 'var(--gold)' }}>
      <h3 style={h3}>{heading}</h3>
      <p style={{ ...small, color: 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>{lordText}</p>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'minmax(110px, max-content) 1fr', gap: '0.4rem 0.8rem', fontSize: 'var(--text-xs)', lineHeight: 1.5 }}>
        {v.rows.map(row => (
          <div key={row.id} style={{ display: 'contents' }}>
            <dt style={{ fontWeight: 600, color: row.id === 'now' ? 'var(--text-gold)' : 'var(--text-primary)' }}>{row.label}</dt>
            <dd style={{ margin: 0, color: row.id === 'now' ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: row.id === 'now' ? 600 : 400 }}>{row.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function PrashnaDreshkanaEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.dreshkana')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const name = (g: GrahaId) => (hi ? GRAHA_HI[g] : GRAHA_NAMES[g])
  const sign = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const sections = useMemo(() => dreshkanaSections(lang), [lang])
  const [picked, setPicked] = useState<number | null>(null)

  const input = useMemo<DreshkanaChart | null>(() => {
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
  const r = useMemo(() => (input ? readDreshkana(input, lang) : null), [input, lang])
  const shown = picked ?? r?.rising.index ?? 0
  const view = useMemo(() => dreshkanaView(shown, lang), [shown, lang])
  const lordText = (v: DreshkanaView) => t('lordLine', { from: v.from, to: v.to, dSign: sign(v.dSign), lord: name(v.lord) })
  const sexText = (s: 'male' | 'female' | 'both' | 'unclear') => t(`sex.${s}`)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
            <div style={tile}><div style={label}>{t('risingLabel')}</div><div style={value}>{r.rising.title}</div></div>
            <div style={tile}><div style={label}>{t('sexLabel')}</div><div style={value}>{r.rising.sex === 'm' ? t('sex.male') : t('sex.female')}</div></div>
            <div style={tile}><div style={label}>{t('lordLabel')}</div><div style={value}>{name(r.rising.lord)}</div></div>
            <div style={{ ...tile, borderColor: CLARITY_TONE[r.clarity] }}><div style={label}>{t('clarityLabel')}</div><div style={{ ...value, color: CLARITY_TONE[r.clarity] }}>{t(`clarity.${r.clarity}`)}</div></div>
            <div style={tile}><div style={label}>{t('theftSexLabel')}</div><div style={value}>{sexText(r.theftSex)}{r.agree != null ? ` · ${r.agree ? t('agree') : t('differ')}` : ''}</div></div>
          </div>
          <Picture v={r.rising} heading={t('risingTitle', { name: r.rising.title })} lordText={lordText(r.rising)} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.map(g => (
              <section key={g.id} aria-labelledby={`dresh-${g.id}`} style={card}>
                <h3 id={`dresh-${g.id}`} style={h3}>{g.title}</h3>
                <ul style={{ ...ul, listStyle: 'none', paddingLeft: 0 }}>
                  {g.items.map(it => <li key={it.id}>{dot(TONE[it.tone ?? 'neutral'])}{it.text}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      {/* ── All 36 ── */}
      <section aria-labelledby="dresh-all" style={card}>
        <h3 id="dresh-all" style={h3}>{t('allTitle')}</h3>
        <p style={{ ...small, fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>{t('allHint')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(70px, max-content) repeat(3, 1fr)', gap: '0.25rem', fontSize: 'var(--text-2xs)' }}>
          {Array.from({ length: 12 }, (_, s) => (
            <div key={s} style={{ display: 'contents' }}>
              <div style={{ alignSelf: 'center', color: 'var(--text-muted)' }}>{sign((s + 1) as Rashi)}</div>
              {[0, 1, 2].map(p => {
                const i = s * 3 + p
                const v = dreshkanaView(i, lang)
                const on = i === shown
                const isRising = r?.rising.index === i
                return (
                  <button key={p} type="button" aria-pressed={on} onClick={() => setPicked(isRising ? null : i)}
                    style={{ padding: '0.25rem 0.35rem', borderRadius: 6, cursor: 'pointer', textAlign: 'left', fontSize: 'var(--text-2xs)', background: on ? 'var(--surface-1)' : 'transparent', border: `1px solid ${on ? 'var(--gold)' : 'var(--border-soft)'}`, color: isRising ? 'var(--text-gold)' : 'var(--text-secondary)', fontWeight: isRising ? 700 : 400 }}>
                    {['I', 'II', 'III'][p]} · {v.sex === 'm' ? t('sexShort.male') : t('sexShort.female')}{isRising ? ` · ${t('risingShort')}` : ''}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        {(picked != null || !r) && <Picture v={view} heading={view.title} lordText={lordText(view)} />}
      </section>

      {/* ── Reference ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
        {sections.map(s => (
          <section key={s.id} aria-labelledby={`dresh-ref-${s.id}`} style={card}>
            <h3 id={`dresh-ref-${s.id}`} style={h3}>{s.title}</h3>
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
