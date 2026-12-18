'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/prashna/PrashnaChildrenEssentials.tsx
//  Prashna Essentials → Children (admins and power users, like all of
//  Essentials): a progeny query read for the cast chart. Verdict strip
//  (promise, pregnancy, sex, safety), then the engine's rule groups, then
//  the chapter's reference notes.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { formatInTimeZone } from 'date-fns-tz'
import { GRAHA_NAMES, RASHI_NAMES, type ChartOutput, type GrahaId, type Rashi } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import { getHoraTable } from '@/lib/engine/nakshatra'
import { readChildren, childrenSections, type ChildrenChart, type ChildrenTone } from '@/lib/engine/prashnaChildren'
import { isDayAt } from '@/features/prashna/prashnaChartInput'

const DAY_MS = 24 * 60 * 60 * 1000
const WEEKDAY_LORD: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

const PROMISE_TONE = { promised: 'var(--teal)', doubtful: 'var(--gold)', denied: 'var(--rose)' } as const
const PREG_TONE = { indicated: 'var(--teal)', mixed: 'var(--gold)', 'not-indicated': 'var(--rose)' } as const
const SAFETY_TONE = { safe: 'var(--teal)', mixed: 'var(--gold)', risky: 'var(--rose)' } as const
const TONE: Record<ChildrenTone, string> = { good: 'var(--teal)', mixed: 'var(--gold)', bad: 'var(--rose)', neutral: 'var(--text-secondary)' }

const card: React.CSSProperties = { padding: '0.75rem 0.85rem', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: 0 }
const h3: React.CSSProperties = { margin: 0, fontSize: 'var(--text-ui)', fontFamily: 'var(--font-display)', color: 'var(--text-gold)' }
const small: React.CSSProperties = { margin: 0, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }
const ul: React.CSSProperties = { margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: 'var(--text-xs)', lineHeight: 1.5, color: 'var(--text-secondary)' }
const tile: React.CSSProperties = { padding: '0.45rem 0.6rem', borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border-soft)' }
const label: React.CSSProperties = { fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }
const value: React.CSSProperties = { fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }
const sub: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }
const dot = (color: string) => <span aria-hidden style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 999, background: color, marginRight: 6, verticalAlign: 'middle' }} />

function horaLordAt(chart: ChartOutput, at: Date): GrahaId | undefined {
  const ms = at.getTime()
  let sunrise = new Date(chart.panchang.sunrise)
  let sunset = new Date(chart.panchang.sunset)
  if (!Number.isFinite(sunrise.getTime()) || !Number.isFinite(sunset.getTime())) return undefined
  if (ms < sunrise.getTime()) {
    sunrise = new Date(sunrise.getTime() - DAY_MS)
    sunset = new Date(sunset.getTime() - DAY_MS)
  }
  const tz = chart.panchang.location?.tz || 'UTC'
  const dayLord = WEEKDAY_LORD[Number(formatInTimeZone(sunrise, tz, 'i')) % 7]
  return getHoraTable(sunrise, sunset, dayLord).find(x => x.start.getTime() <= ms && ms < x.end.getTime())?.lord
}

function afterNoonAt(chart: ChartOutput, at: Date): boolean | undefined {
  const rise = new Date(chart.panchang.sunrise).getTime()
  const set = new Date(chart.panchang.sunset).getTime()
  const ms = at.getTime()
  if (!Number.isFinite(rise) || !Number.isFinite(set)) return undefined
  const noon = rise + (set - rise) / 2
  return ms >= noon
}

export function PrashnaChildrenEssentials({ chart, at }: { chart?: ChartOutput | null; at?: Date | null }) {
  const t = useTranslations('prashna.m1.essentials.children')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const sections = useMemo(() => childrenSections(lang), [lang])
  const [querist, setQuerist] = useState<'male' | 'female'>('female')
  const [breath, setBreath] = useState<'left' | 'right' | ''>('')

  const signName = (r: Rashi) => (hi ? RASHI_HI[r] : RASHI_NAMES[r])
  const grahaName = (g: GrahaId) => (hi ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)

  const input = useMemo<ChildrenChart | null>(() => {
    if (!chart) return null
    const d9 = chart.vargas?.D9
    const d7 = chart.vargas?.D7
    const mandi = chart.upagrahas?.Maandi ?? chart.upagrahas?.Gulika
    const tithiNum = chart.panchang?.tithi?.number
    return {
      ascRashi: chart.lagnas.ascRashi as Rashi,
      ascDegree: chart.lagnas.ascDegree,
      grahas: chart.grahas,
      querist,
      ...(breath ? { breath } : {}),
      paksha: chart.panchang?.tithi?.paksha,
      ...(typeof tithiNum === 'number' ? { tithi: tithiNum } : {}),
      ...(at ? { isDay: isDayAt(chart, at), afterNoon: afterNoonAt(chart, at), horaLord: horaLordAt(chart, at) } : {}),
      ...(mandi ? { mandiLon: mandi.lonSidereal } : {}),
      ...(d9 ? { d9: Object.fromEntries(d9.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
      ...(d7 ? { d7: Object.fromEntries(d7.map(g => [g.id, g.rashi])) as Partial<Record<GrahaId, Rashi>> } : {}),
      ...(chart.vargaLagnas?.D7 != null ? { d7Asc: chart.vargaLagnas.D7 as Rashi } : {}),
    }
  }, [chart, at, querist, breath])
  const r = useMemo(() => (input ? readChildren(input, lang) : null), [input, lang])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {!r ? (
        <section style={card}><p style={small}>{t('castHint')}</p></section>
      ) : (
        <>
          <section aria-labelledby="children-summary" style={{ ...card, borderColor: 'var(--gold)' }}>
            <h3 id="children-summary" style={h3}>{t('summaryTitle')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
              <div style={{ ...tile, borderColor: PROMISE_TONE[r.promise.verdict] }}>
                <div style={label}>{t('promiseLabel')}</div>
                <div style={{ ...value, color: PROMISE_TONE[r.promise.verdict] }}>{t(`promise.${r.promise.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.promise.for, con: r.promise.against })}</div>
              </div>
              <div style={{ ...tile, borderColor: PREG_TONE[r.pregnancy.verdict] }}>
                <div style={label}>{t('pregnancyLabel')}</div>
                <div style={{ ...value, color: PREG_TONE[r.pregnancy.verdict] }}>{t(`pregnancy.${r.pregnancy.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.pregnancy.signs, con: r.pregnancy.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('sexLabel')}</div>
                <div style={value}>{t(`sex.${r.sex.verdict}`)}</div>
                <div style={sub}>{t(`sexBy.${r.sex.by}`, { male: r.sex.male, female: r.sex.female })}</div>
              </div>
              <div style={{ ...tile, borderColor: SAFETY_TONE[r.safety.verdict] }}>
                <div style={label}>{t('safetyLabel')}</div>
                <div style={{ ...value, color: SAFETY_TONE[r.safety.verdict] }}>{t(`safety.${r.safety.verdict}`)}</div>
                <div style={sub}>{t('tally', { pro: r.safety.for, con: r.safety.against })}</div>
              </div>
              <div style={tile}>
                <div style={label}>{t('paceLabel')}</div>
                <div style={value}>{t(`pace.${r.pace}`)}</div>
                {r.twins && <div style={sub}>{t('twins')}</div>}
              </div>
              {r.months && (
                <div style={tile}>
                  <div style={label}>{t('monthsLabel')}</div>
                  <div style={value}>{t('monthsVenus', { n: r.months.venus })}</div>
                  <div style={sub}>{t('monthsLagna', { n: r.months.lagna, rem: r.months.remaining })}</div>
                </div>
              )}
            </div>
            {(r.beeja || r.kshetra) && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.4rem' }}>
                {r.beeja && (
                  <div style={{ ...tile, borderColor: r.beeja.strong ? 'var(--teal)' : 'var(--rose)' }}>
                    <div style={label}>{t('beejaLabel')}</div>
                    <div style={value}>{signName(r.beeja.sign)}</div>
                    <div style={sub}>{t(r.beeja.strong ? 'sphutaStrong' : 'sphutaWeak')}</div>
                  </div>
                )}
                {r.kshetra && (
                  <div style={{ ...tile, borderColor: r.kshetra.strong ? 'var(--teal)' : 'var(--rose)' }}>
                    <div style={label}>{t('kshetraLabel')}</div>
                    <div style={value}>{signName(r.kshetra.sign)}</div>
                    <div style={sub}>{t(r.kshetra.strong ? 'sphutaStrong' : 'sphutaWeak')}</div>
                  </div>
                )}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 0.9rem', alignItems: 'center', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                {t('queristLabel')}
                <select value={querist} onChange={e => setQuerist(e.target.value as 'male' | 'female')}>
                  <option value="female">{t('querist.female')}</option>
                  <option value="male">{t('querist.male')}</option>
                </select>
              </label>
              <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                {t('breathLabel')}
                <select value={breath} onChange={e => setBreath(e.target.value as 'left' | 'right' | '')}>
                  <option value="">{t('breathNone')}</option>
                  <option value="left">{t('breath.left')}</option>
                  <option value="right">{t('breath.right')}</option>
                </select>
              </label>
              {input?.horaLord && <span style={sub}>{t('horaLord', { planet: grahaName(input.horaLord) })}</span>}
              <span style={sub}>{t('queristHint')}</span>
            </div>
            <p style={{ ...small, color: r.grave ? 'var(--rose)' : 'var(--text-muted)', fontSize: 'var(--text-2xs)' }}>
              {r.grave ? t('graveNote', { n: r.grave }) : t('summaryNote')}
            </p>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.75rem', alignItems: 'start' }}>
            {r.groups.filter(g => g.items.length).map(g => (
              <section key={g.id} aria-labelledby={`children-${g.id}`} style={card}>
                <h3 id={`children-${g.id}`} style={h3}>{g.title}</h3>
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
          <section key={s.id} aria-labelledby={`children-ref-${s.id}`} style={card}>
            <h3 id={`children-ref-${s.id}`} style={h3}>{s.title}</h3>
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
