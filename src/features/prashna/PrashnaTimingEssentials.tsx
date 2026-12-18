'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaTimingEssentials.tsx
//  Prashna Essentials → Timing (admins and power users, like all of
//  Essentials): every timing the chapter's six methods give for the cast
//  chart, in one dated list (upcoming first, past last), then the Tajik
//  contacts, the reduced and trisphuta dasha tables over the year, the
//  rule groups, and the chapter's reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { GRAHA_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { readTiming, resultLabel, spanText, timingSections, unitLabel, type DashaPeriod, type TimingChart, type TimingTone, type TimingWindow } from '@/lib/engine/prashnaTiming'

const TONE: Record<TimingTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }
const WHEN_TONE = { past: 'var(--text-muted)', present: 'var(--rose)', future: 'var(--teal)' } as const

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const th: React.CSSProperties = { textAlign: 'left', fontWeight: 600, color: 'var(--text-muted)', fontSize: 'var(--text-3xs)', padding: '0.25rem 0.4rem', borderBottom: '1px solid var(--border-soft)' }
const td: React.CSSProperties = { padding: '0.3rem 0.4rem', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-soft)', verticalAlign: 'top' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

export function PrashnaTimingEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.timing')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const sections = useMemo(() => timingSections(lang), [lang])
  const [karya, setKarya] = useState(1)
  const [showPast, setShowPast] = useState(true)
  const [dashaKind, setDashaKind] = useState<'moon' | 'trisphuta'>('moon')

  const tz = chart?.panchang?.location?.tz || 'UTC'
  const fmtDate = useMemo(() => {
    const f = new Intl.DateTimeFormat(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: tz })
    const fh = new Intl.DateTimeFormat(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: tz })
    return (ms: number, withTime = false) => (withTime ? fh : f).format(new Date(ms))
  }, [hi, tz])
  const gName = (g: GrahaId) => (hi ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)

  const input = useMemo<TimingChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    const mandi = chart.upagrahas?.Maandi ?? chart.upagrahas?.Gulika
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      karyaHouse: karya,
      ...(chart.panchang?.tithi?.paksha ? { paksha: chart.panchang.tithi.paksha } : {}),
      ...(mandi ? { mandiLon: mandi.lonSidereal } : {}),
      ...(at ? { atMs: at.getTime() } : {}),
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
    }
  }, [chart, at, karya])
  const r = useMemo(() => (input ? readTiming(input, lang) : null), [input, lang])

  const relText = (w: TimingWindow) => {
    if (w.days == null) return t('noDate')
    if (w.when === 'present') return t('now')
    return w.days < 0 ? t('ago', { span: spanText(w.days, lang) }) : t('inSpan', { span: spanText(w.days, lang) })
  }
  const windows = r ? r.windows.filter(w => showPast || w.when !== 'past') : []
  const dasha: DashaPeriod[] = r ? (dashaKind === 'trisphuta' && r.trisphuta ? r.trisphuta : r.dasha) : []
  const nextTiming = r?.windows.find(w => w.days != null && w.when !== 'past')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          {/* ── Summary and the karya bhava ── */}
          <section aria-labelledby="timing-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="timing-summary" style={h3}>{t('summaryTitle')}</h3>
            <label style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {t('karyaLabel')}
              <select value={karya} onChange={e => setKarya(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(h => <option key={h} value={h}>{t(`house.${h}`)}</option>)}
              </select>
              <span style={sub}>{t('karyeshIs', { planet: gName(r.karyesh) })}</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.4rem' }}>
              {r.tajik.map(x => (
                <div key={x.role} style={{ ...tile, borderColor: WHEN_TONE[x.when] }}>
                  <div style={label}>{t(x.role === 'lagna-lord' ? 'tajikLagnaLord' : 'tajikKaryesh')}</div>
                  <div style={value}>{x.days == null ? resultLabel(x.result, lang) : x.when === 'present' ? t('now') : x.days < 0 ? t('ago', { span: spanText(x.days, lang) }) : t('inSpan', { span: spanText(x.days, lang) })}</div>
                  <div style={sub}>{gName(x.a)}–{gName(x.b)} · {unitLabel(x.unitA, lang)} + {unitLabel(x.unitB, lang)} → {resultLabel(x.result, lang)}{x.dateMs != null ? ` · ${fmtDate(x.dateMs)}` : ''}</div>
                </div>
              ))}
              {nextTiming && (
                <div style={tile}>
                  <div style={label}>{t('nextLabel')}</div>
                  <div style={value}>{relText(nextTiming)}</div>
                  <div style={sub}>{nextTiming.text}{nextTiming.dateMs != null ? ` · ${fmtDate(nextTiming.dateMs, nextTiming.days != null && Math.abs(nextTiming.days) < 3)}` : ''}</div>
                </div>
              )}
            </div>
            <p style={{ ...small, color: 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>{at ? t('summaryNote') : t('noMoment')}</p>
          </section>

          {/* ── All timings in one list ── */}
          <section aria-labelledby="timing-windows" style={card}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
              <h3 id="timing-windows" style={h3}>{t('windowsTitle')}</h3>
              <label style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={showPast} onChange={e => setShowPast(e.target.checked)} />
                {t('showPast')}
              </label>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={th}>{t('colWhen')}</th>
                    <th style={th}>{t('colDate')}</th>
                    <th style={th}>{t('colMethod')}</th>
                    <th style={th}>{t('colWhat')}</th>
                  </tr>
                </thead>
                <tbody>
                  {windows.map(w => (
                    <tr key={w.id}>
                      <td style={{ ...td, whiteSpace: 'nowrap', color: WHEN_TONE[w.when], fontWeight: 600 }}>{relText(w)}</td>
                      <td style={{ ...td, whiteSpace: 'nowrap' }}>{w.dateMs != null ? fmtDate(w.dateMs, w.days != null && Math.abs(w.days) < 3) : '—'}</td>
                      <td style={{ ...td, whiteSpace: 'nowrap' }}>{t(`method.${w.method}`)}</td>
                      <td style={td}>{w.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── Dasha over the year ── */}
          <section aria-labelledby="timing-dasha" style={card}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
              <h3 id="timing-dasha" style={h3}>{t('dashaTitle')}</h3>
              <select value={dashaKind} onChange={e => setDashaKind(e.target.value as 'moon' | 'trisphuta')} aria-label={t('dashaFrom')}>
                <option value="moon">{t('dashaMoon')}</option>
                <option value="trisphuta" disabled={!r.trisphuta}>{t('dashaTrisphuta')}</option>
              </select>
            </div>
            <p style={{ ...small, fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }}>{t('dashaNote')}</p>
            <div style={{ overflowX: 'auto', maxHeight: 360, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={th}>{t('colPeriod')}</th>
                    <th style={th}>{t('colFrom')}</th>
                    <th style={th}>{t('colTo')}</th>
                    <th style={th}>{t('colLength')}</th>
                  </tr>
                </thead>
                <tbody>
                  {dasha.map(p => {
                    const now = p.startDay <= 0.0001 && p.endDay > 0
                    const mark = p.maha === r.karyesh || p.antar === r.karyesh
                    return (
                      <tr key={`${p.maha}-${p.antar}-${p.startDay}`} style={now ? { background: 'var(--surface-1)' } : undefined}>
                        <td style={{ ...td, fontWeight: now ? 700 : 400, color: now ? 'var(--text-gold)' : mark ? 'var(--teal)' : td.color }}>{gName(p.maha)}–{gName(p.antar)}{now ? ` · ${t('running')}` : ''}</td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{p.startMs != null ? fmtDate(p.startMs, true) : t('dayN', { n: Math.round(p.startDay * 10) / 10 })}</td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{p.endMs != null ? fmtDate(p.endMs, true) : t('dayN', { n: Math.round(p.endDay * 10) / 10 })}</td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{spanText(p.endDay - p.startDay, lang)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── Rule groups ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`timing-${g.id}`} style={card}>
                <h3 id={`timing-${g.id}`} style={h3}>{g.title}</h3>
                <ul style={{ ...ul, listStyle: 'none', paddingLeft: 0 }}>
                  {g.items.map(it => <li key={it.id}>{dot(TONE[it.tone ?? 'neutral'])}{it.text}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      {/* ── Reference ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
        {sections.map(s => (
          <section key={s.id} aria-labelledby={`timing-ref-${s.id}`} style={card}>
            <h3 id={`timing-ref-${s.id}`} style={h3}>{s.title}</h3>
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
