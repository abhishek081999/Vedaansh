'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaSicknessEssentials.tsx
//  Prashna Essentials → Sickness (admins and power users, like all of
//  Essentials): roga praśna read for the cast chart. Verdict strip
//  (recovery tally, Lagna state, duration, diagnosis, seat), then the
//  engine's rule groups, then the chapter's reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { NAKSHATRA_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { houseBodyLabel, readSickness, seatZoneLabel, sicknessSections, type SicknessChart, type SicknessTone } from '@/lib/engine/prashnaSickness'
import { isDayAt } from '@/features/prashna/prashnaChartInput'

const TONE: Record<SicknessTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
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

export function PrashnaSicknessEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.sickness')
  const { lang } = useLang()
  const sections = useMemo(() => sicknessSections(lang), [lang])
  const [birthNak, setBirthNak] = useState<number | ''>('')
  const [birthPada, setBirthPada] = useState(1)
  const [weekday, setWeekday] = useState<number | ''>('')
  const [tithi, setTithi] = useState<number | ''>('')
  const [touched, setTouched] = useState<number | ''>('')
  const [arudhaNum, setArudhaNum] = useState('')
  const [wedding, setWedding] = useState(false)
  const arudhaN = /^\d+$/.test(arudhaNum.trim()) && +arudhaNum >= 1 && +arudhaNum <= 108 ? +arudhaNum : null
  const weekdayNames = useMemo(() => {
    const f = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', timeZone: 'UTC' })
    return [0, 1, 2, 3, 4, 5, 6].map(d => f.format(new Date(Date.UTC(2026, 0, 4 + d))))
  }, [lang])

  const input = useMemo<SicknessChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    const mandi = chart.upagrahas?.Maandi ?? chart.upagrahas?.Gulika
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      paksha: chart.panchang?.tithi?.paksha,
      ...(at ? { isDay: isDayAt(chart, at) } : {}),
      ...(mandi ? { mandiLon: mandi.lonSidereal } : {}),
      ...(birthNak !== '' ? { birthNakshatra: birthNak, birthPada } : {}),
      ...(weekday !== '' ? { onsetWeekday: weekday } : {}),
      ...(tithi !== '' ? { onsetTithi: tithi } : {}),
      ...(touched !== '' ? { touchedHouse: touched } : {}),
      ...(arudhaN ? { arudhaNumber: arudhaN } : {}),
      ...(wedding ? { weddingChart: true } : {}),
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart, at, birthNak, birthPada, weekday, tithi, touched, arudhaN, wedding])
  const r = useMemo(() => (input ? readSickness(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="sickness-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="sickness-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={{ ...tile, borderColor: VERDICT_TONE[r.recovery.verdict] }}>
                <div style={label}>{t('recoveryLabel')}</div>
                <div style={{ ...value, color: VERDICT_TONE[r.recovery.verdict] }}>{t(`verdict.${r.recovery.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.recovery.for, con: r.recovery.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('stateLabel')}</div>
                <div style={value}>{t(`state.${r.lagnaState}`)}</div>
                <div style={sub}>{t(`duration.${r.duration}`)}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('diagnosisLabel')}</div>
                <div style={value}>{t(`diagnosis.${r.diagnosis}`)}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('seatLabel')}</div>
                <div style={value}>{seatZoneLabel(r.seat.dreshkana, lang)}</div>
                <div style={sub}>{t('seatSign', { zone: seatZoneLabel(r.seat.bySign, lang) })}</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                {t('birthLabel')}
                <select value={birthNak} onChange={e => setBirthNak(e.target.value === '' ? '' : Number(e.target.value))}>
                  <option value="">{t('birthNone')}</option>
                  {(lang === 'hi' ? NAKSHATRA_HI : NAKSHATRA_NAMES).map((n, i) => <option key={i} value={i}>{n}</option>)}
                </select>
              </label>
              <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                {t('padaLabel')}
                <select value={birthPada} disabled={birthNak === ''} onChange={e => setBirthPada(Number(e.target.value))}>
                  {[1, 2, 3, 4].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <span style={sub}>{t('birthHint')}</span>
            </div>
            <details style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              <summary style={{ cursor: 'pointer' }}>{t('moreTitle')}</summary>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 0.9rem', alignItems: 'center', marginTop: '0.4rem' }}>
                <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {t('onsetDayLabel')}
                  <select value={weekday} onChange={e => setWeekday(e.target.value === '' ? '' : Number(e.target.value))}>
                    <option value="">{t('birthNone')}</option>
                    {weekdayNames.map((n, i) => <option key={i} value={i}>{n}</option>)}
                  </select>
                </label>
                <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {t('onsetTithiLabel')}
                  <select value={tithi} onChange={e => setTithi(e.target.value === '' ? '' : Number(e.target.value))}>
                    <option value="">{t('birthNone')}</option>
                    {Array.from({ length: 30 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{t(n <= 15 ? 'tithiShukla' : 'tithiKrishna', { n: n <= 15 ? n : n - 15 })}</option>)}
                  </select>
                </label>
                <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {t('touchedLabel')}
                  <select value={touched} onChange={e => setTouched(e.target.value === '' ? '' : Number(e.target.value))} style={{ maxWidth: 220 }}>
                    <option value="">{t('birthNone')}</option>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(h => <option key={h} value={h}>{houseBodyLabel(h, lang)}</option>)}
                  </select>
                </label>
                <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  {t('arudhaLabel')}
                  <input type="number" min={1} max={108} inputMode="numeric" value={arudhaNum} onChange={e => setArudhaNum(e.target.value)} style={{ width: 64 }} aria-invalid={arudhaNum.trim() !== '' && !arudhaN} />
                </label>
                <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  <input type="checkbox" checked={wedding} onChange={e => setWedding(e.target.checked)} />
                  {t('weddingLabel')}
                </label>
              </div>
            </details>
            <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
              {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
            </p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`sickness-${g.id}`} style={card}>
                <h3 id={`sickness-${g.id}`} style={h3}>{g.title}</h3>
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
          <section key={s.id} aria-labelledby={`sickness-ref-${s.id}`} style={card}>
            <h3 id={`sickness-ref-${s.id}`} style={h3}>{s.title}</h3>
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
